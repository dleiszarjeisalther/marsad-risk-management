import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MarsadLocale } from '@/types/marsad';

interface MarsadPaginationProps {
    locale: MarsadLocale;
    totalItems: number;
    currentPage: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
}

export function MarsadPagination({
    locale,
    totalItems,
    currentPage,
    pageSize,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [5, 10, 20, 50],
}: MarsadPaginationProps) {
    const isAr = locale !== 'en';
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);

    if (totalItems === 0) {
        return null;
    }

    const startItem = (safePage - 1) * pageSize + 1;
    const endItem = Math.min(totalItems, safePage * pageSize);

    const PrevIcon = isAr ? ChevronRight : ChevronLeft;
    const NextIcon = isAr ? ChevronLeft : ChevronRight;

    // Build compact window of page numbers
    const pages: (number | 'ellipsis')[] = [];
    for (let p = 1; p <= totalPages; p++) {
        if (
            p === 1 ||
            p === totalPages ||
            (p >= safePage - 1 && p <= safePage + 1)
        ) {
            pages.push(p);
        } else if (pages[pages.length - 1] !== 'ellipsis') {
            pages.push('ellipsis');
        }
    }

    return (
        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--marsad-line)] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--marsad-mute)] sm:justify-start">
                <span>
                    {isAr
                        ? `عرض ${startItem}–${endItem} من ${totalItems}`
                        : `Showing ${startItem}–${endItem} of ${totalItems}`}
                </span>

                {onPageSizeChange && (
                    <label className="inline-flex items-center gap-1.5">
                        <span>{isAr ? 'لكل صفحة:' : 'Per page:'}</span>
                        <select
                            value={pageSize}
                            onChange={(e) => {
                                onPageSizeChange(Number(e.target.value));
                                onPageChange(1);
                            }}
                            aria-label={isAr ? 'عدد العناصر' : 'Items per page'}
                            className="min-h-[34px] rounded-lg border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-2 text-xs text-[var(--marsad-ink)]"
                        >
                            {pageSizeOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                    {opt}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>

            <nav
                aria-label={isAr ? 'ترقيم الصفحات' : 'Pagination'}
                className="flex items-center justify-between gap-1.5 sm:justify-end"
            >
                <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => onPageChange(safePage - 1)}
                    className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-xs font-semibold transition hover:border-[var(--marsad-brand)] disabled:pointer-events-none disabled:opacity-40"
                >
                    <PrevIcon className="size-4" aria-hidden="true" />
                    <span>{isAr ? 'السابق' : 'Prev'}</span>
                </button>

                <div className="hidden items-center gap-1 sm:flex">
                    {pages.map((p, idx) =>
                        p === 'ellipsis' ? (
                            <span
                                key={`el-${idx}`}
                                className="px-2 text-xs text-[var(--marsad-mute)]"
                            >
                                …
                            </span>
                        ) : (
                            <button
                                key={p}
                                type="button"
                                onClick={() => onPageChange(p)}
                                aria-current={
                                    p === safePage ? 'page' : undefined
                                }
                                className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl px-2.5 text-xs font-semibold transition ${
                                    p === safePage
                                        ? 'bg-[var(--marsad-brand)] text-white dark:text-[#0d1417]'
                                        : 'border border-[var(--marsad-line)] bg-[var(--marsad-card)] hover:border-[var(--marsad-brand)]'
                                }`}
                            >
                                {p}
                            </button>
                        ),
                    )}
                </div>

                <span className="text-xs font-semibold text-[var(--marsad-mute)] sm:hidden">
                    {safePage} / {totalPages}
                </span>

                <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => onPageChange(safePage + 1)}
                    className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-xl border border-[var(--marsad-line)] bg-[var(--marsad-card)] px-3 text-xs font-semibold transition hover:border-[var(--marsad-brand)] disabled:pointer-events-none disabled:opacity-40"
                >
                    <span>{isAr ? 'التالي' : 'Next'}</span>
                    <NextIcon className="size-4" aria-hidden="true" />
                </button>
            </nav>
        </div>
    );
}
