import {Link} from "react-router";

const Navbar = () => {
    return (
        <nav className="navbar">
            <Link to="/" className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-[linear-gradient(145deg,var(--color-brand-red),#b81717)] text-sm font-bold text-white shadow-[0_14px_30px_rgba(219,26,26,0.22)]">
                    R
                </div>
                <div className="flex flex-col">
                    <p className="display-title text-2xl leading-none tracking-[-0.03em] text-[var(--color-brand-ink-deep)]">resumeEditor</p>
                    <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-[var(--color-brand-ink)]">Professional Resume Review</p>
                </div>
            </Link>
            <Link to="/upload" className="primary-button w-fit px-5 py-3">
                New Review
            </Link>
        </nav>
    )
}
export default Navbar
