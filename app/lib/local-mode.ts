import pdfWorkerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const DB_NAME = "resumind-local-db";
const DB_VERSION = 1;
const FILE_STORE = "files";
const KV_PREFIX = "resumind:kv:";
const LOCAL_USER: PuterUser = {
    uuid: "local-user",
    username: "Local User",
};

let dbPromise: Promise<IDBDatabase> | null = null;
let pdfJsPromise: Promise<any> | null = null;

function getDb() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(FILE_STORE)) {
                db.createObjectStore(FILE_STORE, { keyPath: "path" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    return dbPromise;
}

async function withStore<T>(
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => Promise<T>
) {
    const db = await getDb();
    const tx = db.transaction(FILE_STORE, mode);
    const store = tx.objectStore(FILE_STORE);
    return run(store);
}

function requestToPromise<T>(request: IDBRequest<T>) {
    return new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function loadPdfJs() {
    if (!pdfJsPromise) {
        pdfJsPromise = import("pdfjs-dist/build/pdf.mjs").then((lib) => {
            lib.GlobalWorkerOptions.workerSrc = pdfWorkerSrc;
            return lib;
        });
    }

    return pdfJsPromise;
}

function normalizeText(text: string) {
    return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function uniqueWords(text: string) {
    const stopWords = new Set([
        "the", "and", "for", "with", "that", "this", "from", "your", "you",
        "are", "was", "were", "have", "has", "had", "job", "role", "resume",
        "work", "using", "use", "into", "than", "then", "they", "them", "their",
        "our", "out", "all", "not", "can", "will", "would", "should", "about",
        "into", "over", "under", "also", "more", "most", "less", "very", "such",
        "skills", "skill", "experience", "description", "title", "candidate",
    ]);

    return [...new Set(
        normalizeText(text)
            .split(/[^a-z0-9+#.]+/)
            .filter((word) => word.length > 2 && !stopWords.has(word))
    )];
}

function scoreClamp(value: number) {
    return Math.max(0, Math.min(100, Math.round(value)));
}

function makeTips(good: string[], improve: string[]) {
    return [
        ...good.slice(0, 2).map((tip) => ({ type: "good" as const, tip, explanation: tip })),
        ...improve.slice(0, 2).map((tip) => ({ type: "improve" as const, tip, explanation: tip })),
    ];
}

function makeATSTips(good: string[], improve: string[]) {
    return [
        ...good.slice(0, 2).map((tip) => ({ type: "good" as const, tip })),
        ...improve.slice(0, 2).map((tip) => ({ type: "improve" as const, tip })),
    ];
}

function extractJobDetails(prompt: string) {
    const titleMatch = prompt.match(/The job title is:\s*(.*)/i);
    const descriptionMatch = prompt.match(/The job description is:\s*([\s\S]*?)Provide the feedback using the following format:/i);

    return {
        jobTitle: titleMatch?.[1]?.trim() ?? "",
        jobDescription: descriptionMatch?.[1]?.trim() ?? "",
    };
}

async function extractPdfText(blob: Blob) {
    const lib = await loadPdfJs();
    const data = await blob.arrayBuffer();
    const pdf = await lib.getDocument({ data }).promise;
    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
            .map((item: any) => ("str" in item ? item.str : ""))
            .join(" ");
        pages.push(pageText);
    }

    return pages.join("\n");
}

function buildFeedback(resumeText: string, jobTitle: string, jobDescription: string): Feedback {
    const normalizedResume = normalizeText(resumeText);
    const resumeWords = new Set(uniqueWords(resumeText));
    const jobKeywords = uniqueWords(`${jobTitle} ${jobDescription}`).slice(0, 20);
    const keywordMatches = jobKeywords.filter((word) => resumeWords.has(word));
    const keywordRatio = jobKeywords.length > 0 ? keywordMatches.length / jobKeywords.length : 0.5;

    const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(resumeText);
    const hasPhone = /(\+\d{1,3}[\s-]?)?(\(?\d{3}\)?[\s-]?)?\d{3}[\s-]?\d{4}/.test(resumeText);
    const hasLinkedIn = /linkedin\.com|linkedin/i.test(normalizedResume);
    const hasSummary = /\bsummary\b|\bprofile\b|\bobjective\b/.test(normalizedResume);
    const hasSkills = /\bskills\b|\btechnical skills\b|\bcore competencies\b/.test(normalizedResume);
    const hasExperience = /\bexperience\b|\bwork history\b|\bemployment\b/.test(normalizedResume);
    const hasEducation = /\beducation\b|\bdegree\b|\buniversity\b|\bcollege\b/.test(normalizedResume);
    const quantifiedBullets = (resumeText.match(/\b\d+[%+]?|\$\d+|increased|reduced|improved|led|built|shipped|delivered/gi) ?? []).length;
    const bulletCount = (resumeText.match(/(^|\n)\s*[-•*]/g) ?? []).length;
    const wordCount = resumeText.trim().split(/\s+/).filter(Boolean).length;
    const presentCoreSections = [hasSkills, hasExperience, hasEducation].filter(Boolean).length;

    const keywordScore =
        jobKeywords.length === 0
            ? 55
            : keywordRatio >= 0.7
                ? 92
                : keywordRatio >= 0.5
                    ? 78
                    : keywordRatio >= 0.35
                        ? 64
                        : keywordRatio >= 0.2
                            ? 48
                            : 30;

    const impactScore =
        quantifiedBullets >= 10
            ? 92
            : quantifiedBullets >= 6
                ? 78
                : quantifiedBullets >= 3
                    ? 62
                    : quantifiedBullets >= 1
                        ? 45
                        : 28;

    const structureBase =
        (hasSummary ? 14 : 0) +
        (hasSkills ? 18 : 0) +
        (hasExperience ? 24 : 0) +
        (hasEducation ? 16 : 0) +
        (bulletCount >= 8 ? 18 : bulletCount >= 4 ? 10 : bulletCount >= 1 ? 4 : 0);

    const contactScore =
        (hasEmail ? 16 : 0) +
        (hasPhone ? 16 : 0) +
        (hasLinkedIn ? 8 : 0);

    const lengthScore =
        wordCount >= 350 && wordCount <= 850
            ? 18
            : wordCount >= 220 && wordCount <= 950
                ? 10
                : 0;

    const atsScore = scoreClamp(
        10 +
        contactScore +
        (hasSkills ? 14 : 0) +
        keywordScore * 0.52 +
        (bulletCount >= 5 ? 6 : 0) -
        (!hasSkills ? 12 : 0) -
        (!hasExperience ? 10 : 0)
    );

    const toneScore = scoreClamp(
        12 +
        impactScore * 0.58 +
        (bulletCount >= 8 ? 12 : bulletCount >= 4 ? 7 : bulletCount >= 1 ? 2 : 0) +
        lengthScore -
        (wordCount > 1100 ? 10 : 0)
    );

    const contentScore = scoreClamp(
        8 +
        (hasSummary ? 12 : 0) +
        (hasExperience ? 24 : 0) +
        (hasEducation ? 12 : 0) +
        impactScore * 0.34 +
        keywordScore * 0.22 -
        (wordCount < 180 ? 12 : 0)
    );

    const structureScore = scoreClamp(
        6 +
        structureBase -
        (presentCoreSections <= 1 ? 16 : presentCoreSections === 2 ? 6 : 0)
    );

    const skillsScore = scoreClamp(
        8 +
        (hasSkills ? 22 : 0) +
        keywordScore * 0.58 +
        (keywordMatches.length >= 8 ? 8 : keywordMatches.length >= 5 ? 4 : 0) -
        (!hasSkills ? 12 : 0)
    );

    const overallScore = scoreClamp(
        atsScore * 0.28 +
        toneScore * 0.14 +
        contentScore * 0.24 +
        structureScore * 0.18 +
        skillsScore * 0.16
    );

    const missingKeywords = jobKeywords.filter((word) => !resumeWords.has(word)).slice(0, 5);
    const goodCommon: string[] = [];
    const improveCommon: string[] = [];

    if (hasExperience) goodCommon.push("The resume includes work experience, which gives recruiters real context.");
    if (quantifiedBullets > 5) goodCommon.push("There are measurable results in the resume, which strengthens credibility.");
    if (keywordMatches.length > 0) goodCommon.push(`The resume already matches important role keywords such as ${keywordMatches.slice(0, 4).join(", ")}.`);

    if (!hasEmail || !hasPhone) improveCommon.push("Add complete contact information at the top so recruiters can reach you quickly.");
    if (!hasSkills) improveCommon.push("Add a dedicated skills section to improve ATS parsing.");
    if (keywordRatio < 0.35 && jobKeywords.length > 0) improveCommon.push("Mirror more keywords from the job description so the resume matches the target role better.");
    if (quantifiedBullets < 4) improveCommon.push("Add more numbers and outcomes to show business impact instead of only responsibilities.");
    if (wordCount < 180) improveCommon.push("The resume is very short and may need more detail about achievements and technologies.");
    if (!hasSummary) improveCommon.push("Add a short professional summary that aligns with the target job.");

    return {
        overallScore,
        ATS: {
            score: atsScore,
            tips: makeATSTips(
                [
                    ...(hasSkills ? ["A dedicated skills section helps ATS systems classify the resume faster."] : []),
                    ...(keywordMatches.length > 0 ? [`Matched keywords include ${keywordMatches.slice(0, 4).join(", ")}.`] : []),
                ],
                improveCommon
            ),
        },
        toneAndStyle: {
            score: toneScore,
            tips: makeTips(
                [
                    ...(quantifiedBullets > 5 ? ["The wording includes results and outcomes instead of only task lists."] : []),
                    ...(bulletCount > 5 ? ["Bullet formatting makes the resume easier to scan."] : []),
                ],
                [
                    ...(quantifiedBullets < 4 ? ["Rewrite more bullets to start with strong action verbs and include metrics."] : []),
                    ...(wordCount > 1000 ? ["Tighten long sections so the strongest points stand out faster."] : []),
                ]
            ),
        },
        content: {
            score: contentScore,
            tips: makeTips(
                goodCommon,
                improveCommon
            ),
        },
        structure: {
            score: structureScore,
            tips: makeTips(
                [
                    ...(hasSummary ? ["A summary/profile section helps frame the candidate quickly."] : []),
                    ...(hasEducation ? ["Education is clearly represented, which rounds out the profile."] : []),
                ],
                [
                    ...(!hasSummary ? ["Add a short summary tailored to the target role near the top."] : []),
                    ...(!hasExperience ? ["Add a clear experience section with dates, role names, and achievements."] : []),
                ]
            ),
        },
        skills: {
            score: skillsScore,
            tips: makeTips(
                [
                    ...(keywordMatches.length > 0 ? [`Relevant skills already appear in the resume, including ${keywordMatches.slice(0, 5).join(", ")}.`] : []),
                ],
                [
                    ...(missingKeywords.length > 0 ? [`Consider adding missing role keywords such as ${missingKeywords.join(", ")}.`] : []),
                    ...(!hasSkills ? ["Create a focused skills section for tools, languages, frameworks, and domain skills."] : []),
                ]
            ),
        },
    };
}

function makeResponse(content: string): AIResponse {
    return {
        index: 0,
        message: {
            role: "assistant",
            content,
            refusal: null,
            annotations: [],
        },
        logprobs: null,
        finish_reason: "stop",
        usage: [],
        via_ai_chat_service: false,
    };
}

export async function localCheckAuthStatus() {
    return true;
}

export async function localGetUser() {
    return LOCAL_USER;
}

export async function localUpload(files: File[] | Blob[]) {
    const blob = files[0];
    if (!blob) return;

    const name = blob instanceof File ? blob.name : `file-${crypto.randomUUID()}`;
    const path = `local://files/${crypto.randomUUID()}/${name}`;
    const record = {
        path,
        blob,
        name,
        created: Date.now(),
        modified: Date.now(),
        size: blob.size,
    };

    await withStore("readwrite", async (store) => {
        await requestToPromise(store.put(record));
        return undefined;
    });

    return {
        id: path,
        uid: "local",
        name,
        path,
        is_dir: false,
        parent_id: "local-root",
        parent_uid: "local-root",
        created: record.created,
        modified: record.modified,
        accessed: record.modified,
        size: blob.size,
        writable: true,
    } satisfies FSItem;
}

export async function localRead(path: string) {
    const record = await withStore("readonly", async (store) =>
        requestToPromise<{ blob: Blob } | undefined>(store.get(path))
    );

    return record?.blob;
}

export async function localDelete(path: string) {
    await withStore("readwrite", async (store) => {
        await requestToPromise(store.delete(path));
        return undefined;
    });
}

export async function localReaddir() {
    const items = await withStore("readonly", async (store) =>
        requestToPromise<any[]>(store.getAll())
    );

    return items.map((item) => ({
        id: item.path,
        uid: "local",
        name: item.name,
        path: item.path,
        is_dir: false,
        parent_id: "local-root",
        parent_uid: "local-root",
        created: item.created,
        modified: item.modified,
        accessed: item.modified,
        size: item.size,
        writable: true,
    })) as FSItem[];
}

export async function localGetKV(key: string) {
    return localStorage.getItem(`${KV_PREFIX}${key}`);
}

export async function localSetKV(key: string, value: string) {
    localStorage.setItem(`${KV_PREFIX}${key}`, value);
    return true;
}

export async function localDeleteKV(key: string) {
    localStorage.removeItem(`${KV_PREFIX}${key}`);
    return true;
}

export async function localListKV(pattern: string, returnValues = false) {
    const prefix = pattern.endsWith("*")
        ? `${KV_PREFIX}${pattern.slice(0, -1)}`
        : `${KV_PREFIX}${pattern}`;

    const keys = Object.keys(localStorage).filter((key) => key.startsWith(prefix));

    if (!returnValues) {
        return keys.map((key) => key.replace(KV_PREFIX, ""));
    }

    return keys.map((key) => ({
        key: key.replace(KV_PREFIX, ""),
        value: localStorage.getItem(key) ?? "",
    })) as KVItem[];
}

export async function localFlushKV() {
    Object.keys(localStorage)
        .filter((key) => key.startsWith(KV_PREFIX))
        .forEach((key) => localStorage.removeItem(key));
    return true;
}

export async function localFeedback(path: string, prompt: string) {
    const blob = await localRead(path);
    if (!blob) {
        throw new Error("Uploaded file could not be read from local storage.");
    }

    const resumeText = await extractPdfText(blob);
    const { jobTitle, jobDescription } = extractJobDetails(prompt);
    const feedback = buildFeedback(resumeText, jobTitle, jobDescription);
    return makeResponse(JSON.stringify(feedback));
}

export async function localImg2Txt(image: string | File | Blob) {
    if (typeof image === "string") return image;
    return `Image received (${image.size} bytes)`;
}

export async function localChat(prompt: string | ChatMessage[]) {
    const text =
        typeof prompt === "string"
            ? prompt
            : JSON.stringify(prompt);
    return makeResponse(text);
}
