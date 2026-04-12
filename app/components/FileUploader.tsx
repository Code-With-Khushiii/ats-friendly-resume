import {useCallback, useState} from 'react'
import {useDropzone} from 'react-dropzone'
import { formatSize } from '../lib/utils'

interface FileUploaderProps {
    onFileSelect?: (file: File | null) => void;
}

const FileUploader = ({ onFileSelect }: FileUploaderProps) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const file = acceptedFiles[0] || null;
        setSelectedFile(file);
        onFileSelect?.(file);
    }, [onFileSelect]);

    const maxFileSize = 20 * 1024 * 1024; // 20MB in bytes

    const {getRootProps, getInputProps} = useDropzone({
        onDrop,
        multiple: false,
        accept: { 'application/pdf': ['.pdf']},
        maxSize: maxFileSize,
    })

    return (
        <div className="gradient-border w-full">
            <div {...getRootProps()} className="surface-card cursor-pointer p-6 text-center">
                <input {...getInputProps()} />

                <div className="space-y-4">
                    {selectedFile ? (
                        <div className="uploader-selected-file" onClick={(e) => e.stopPropagation()}>
                            <img src="/images/pdf.png" alt="pdf" className="size-10" />
                            <div className="flex items-center space-x-3">
                                <div>
                                    <p className="text-sm font-medium text-gray-700 truncate max-w-xs">
                                        {selectedFile.name}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        {formatSize(selectedFile.size)}
                                    </p>
                                </div>
                            </div>
                            <button className="p-2 cursor-pointer" onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFile(null);
                                onFileSelect?.(null)
                            }}>
                                <img src="/icons/cross.svg" alt="remove" className="w-4 h-4" />
                            </button>
                        </div>
                    ): (
                        <div className="py-4">
                            <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-[rgba(140,199,196,0.18)]">
                                <img src="/icons/info.svg" alt="upload" className="size-12" />
                            </div>
                            <p className="text-lg text-[var(--color-brand-ink-deep)]">
                                <span className="font-semibold">
                                    Click to upload
                                </span> or drag and drop
                            </p>
                            <p className="mt-2 text-sm uppercase tracking-[0.18em] text-[var(--color-brand-ink)]">PDF only, up to {formatSize(maxFileSize)}</p>
                            <p className="text-sm text-[var(--color-brand-ink)]">Designed for final resumes tailored to a single target role.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
export default FileUploader
