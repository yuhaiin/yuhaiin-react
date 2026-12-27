import { clsx } from "clsx";
import { History, Plus } from 'lucide-react';
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pagination } from './pagination';
import { ui } from "./styles";
import { type Density, Card, CardHeader, CardBody, CardFooter } from "./card";
import { ListItem } from "./list-item";

type CardListProps<T> = {
    items: T[];
    onClickItem?: (item: T, index: number) => void;
    renderListItem: (item: T, index: number) => React.ReactNode;
    footer?: React.ReactNode;
    header?: React.ReactNode;
    getKey?: (item: T) => string | number;
    animated?: boolean | "auto";
    animationLimit?: number;
    density?: Density;
    bodyClassName?: string;
    listClassName?: string;
    /** Replays the entrance on the whole list when listKey changes; rows swap without waiting for an exit. */
    listKey?: string;
    listMotion?: HTMLMotionProps<'div'>;
};

export function CardList<T>({
    items,
    onClickItem,
    footer,
    renderListItem: body,
    header,
    getKey,
    animated = "auto",
    animationLimit = 100,
    density = "normal",
    bodyClassName,
    listClassName,
    listKey,
    listMotion
}: CardListProps<T>) {
    const { t } = useTranslation('common');
    const shouldAnimate = animated === true || (animated === "auto" && items.length <= animationLimit);

    const renderItem = (child: T, index: number) => {
        const key = getKey ? getKey(child) : index;
        const item = (
            <ListItem density={density} onClick={onClickItem ? () => onClickItem(child, index) : undefined}>
                {body(child, index)}
            </ListItem>
        );

        if (!shouldAnimate) {
            return <div key={key}>{item}</div>;
        }

        return (
            <motion.div
                key={key}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.15 }}
            >
                {item}
            </motion.div>
        );
    };

    const listClasses = clsx("flex flex-col gap-3", listClassName);
    const rows = items.length > 0 ? (
        shouldAnimate ? (
            <AnimatePresence initial={false} mode="popLayout">
                {items.map(renderItem)}
            </AnimatePresence>
        ) : items.map(renderItem)
    ) : (
        <div className="text-center text-ui-muted p-5 opacity-50">
            <History className="block mb-2 mx-auto" size={40} />
            {t('state.noRecords')}
        </div>
    );

    return (
        <Card density={density}>
            {header && <CardHeader>{header}</CardHeader>}
            <CardBody className={bodyClassName}>
                {listMotion
                    ? <motion.div key={listKey} className={listClasses} {...listMotion}>{rows}</motion.div>
                    : <div className={listClasses}>{rows}</div>}
            </CardBody>
            {footer && (
                <CardFooter compact={density === "compact"}>
                    <div className="flex justify-center">
                        {footer}
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}

type CardRowListProps<T> = CardListProps<T> & {
    onAddNew?: (name: string) => void;
    adding?: boolean;
    layout?: "grid" | "list";
    paginated?: boolean;
    pageSize?: number;
    currentPage?: number;
    totalItems?: number;
    onPageChange?: (page: number) => void;
    getItemIndex?: (item: T, localIndex: number) => number;
};

export function CardRowList<T>({
    items,
    onClickItem,
    footer,
    renderListItem: body,
    header,
    onAddNew,
    adding,
    animated = "auto",
    animationLimit = 100,
    density = "normal",
    getKey,
    layout = "grid",
    paginated = false,
    pageSize = 8,
    currentPage,
    totalItems,
    onPageChange,
    getItemIndex
}: CardRowListProps<T>) {
    const { t } = useTranslation('common');
    const [newdata, setNewdata] = useState({ value: '' });
    const [localPage, setLocalPage] = useState(1);
    const shouldAnimate = animated === true || (animated === "auto" && items.length <= animationLimit);
    const controlledPage = currentPage !== undefined && onPageChange !== undefined;
    const itemTotal = paginated ? (totalItems ?? items.length) : items.length;
    const totalPages = Math.max(1, Math.ceil(itemTotal / pageSize));
    const pageValue = controlledPage ? currentPage : localPage;
    const safePage = Math.min(Math.max(pageValue, 1), totalPages);
    const start = paginated && !controlledPage ? (safePage - 1) * pageSize : 0;
    const visibleItems = paginated && !controlledPage ? items.slice(start, start + pageSize) : items;

    const changePage = (page: number) => {
        const next = Math.min(Math.max(page, 1), totalPages);
        if (controlledPage) onPageChange(next);
        else setLocalPage(next);
    };

    const submitNewData = () => {
        const value = newdata.value.trim();
        if (!value || adding) return;
        onAddNew?.(value);
        setNewdata({ value: '' });
    };

    const renderAddNew = (compact = false) => (
        <div
            className={clsx(
                "group flex items-center rounded-ui-md border border-dashed border-ui-border bg-ui-surface-muted/70 transition-colors duration-200",
                "hover:border-ui-primary/40 hover:bg-ui-primary-soft/50",
                compact ? "min-h-[42px] px-3" : "min-h-[50px] px-4"
            )}
        >
            <div className="flex items-center w-full">
                <input
                    value={newdata.value}
                    onChange={(e) => setNewdata({ value: e.target.value })}
                    placeholder={t('state.createNew')}
                    className="w-full min-w-0 py-2 text-sm font-medium bg-transparent border-0 focus:outline-none placeholder:text-ui-muted"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') submitNewData();
                    }}
                    autoComplete="off"
                    disabled={adding}
                />
                <button
                    aria-label={t("state.createNew")}
                    onClick={submitNewData}
                    className={clsx(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-ui-sm bg-transparent border-0 text-ui-primary cursor-pointer transition-colors",
                        "hover:bg-ui-surface disabled:text-ui-muted disabled:cursor-not-allowed",
                        ui.focusRing
                    )}
                    disabled={!newdata.value.trim() || adding}
                >
                    {adding ? (
                        <div className="inline-block w-5 h-5 align-text-bottom border-2 border-current border-r-transparent rounded-full animate-spin" />
                    ) : <Plus size={20} />}
                </button>
            </div>
        </div>
    );

    const renderRowItem = (value: T, localIndex: number) => {
        const index = getItemIndex ? getItemIndex(value, localIndex) : start + localIndex;
        const key = getKey ? getKey(value) : index;
        const isLast = localIndex === visibleItems.length - 1;
        const item = (
            <div className={clsx("flex", layout === "list" && !isLast && "border-b border-ui-border/70")}>
                <ListItem
                    density={density}
                    flat={layout === "list"}
                    className={clsx(
                        "group w-full",
                        layout === "list" && [
                            "min-h-[64px] rounded-none border-0 bg-transparent px-3.5 py-3 shadow-none",
                            "hover:bg-ui-surface-muted/70 hover:translate-x-0",
                            "transition-colors duration-150"
                        ]
                    )}
                    onClick={onClickItem ? () => onClickItem(value, index) : undefined}
                >
                    {body(value, index)}
                </ListItem>
            </div>
        );

        if (!shouldAnimate) {
            return <React.Fragment key={key}>{item}</React.Fragment>;
        }

        return (
            <motion.div
                key={key}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.15 }}
            >
                {item}
            </motion.div>
        );
    };

    return (
        <Card density={density} className={layout === "list" ? "overflow-hidden shadow-ui-card" : undefined}>
            {(header || (onAddNew && layout === "list")) && (
                <CardHeader className={layout === "list" && onAddNew ? "flex-wrap gap-3" : undefined}>
                    {header && <div className="min-w-0 flex-1">{header}</div>}
                    {onAddNew && layout === "list" && (
                        <div className="w-full max-w-[320px] shrink-0">
                            {renderAddNew(true)}
                        </div>
                    )}
                </CardHeader>
            )}
            <CardBody className={layout === "list" ? "!p-0" : undefined}>
                <div className={clsx(
                    layout === "list"
                        ? "flex flex-col"
                        : "grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-4"
                )}>
                    {shouldAnimate ? (
                        <AnimatePresence initial={false} mode="popLayout">
                            {visibleItems.map(renderRowItem)}
                        </AnimatePresence>
                    ) : visibleItems.map(renderRowItem)}

                    {onAddNew && layout === "grid" &&
                        <div className="flex">
                            {renderAddNew()}
                        </div>
                    }
                </div>

                {items.length === 0 && !onAddNew && (
                    <div className="text-center text-ui-muted p-3">
                        {t('state.noRecords')}
                    </div>
                )}
            </CardBody>

            {(footer || paginated) && (
                <CardFooter compact={density === "compact"} className={clsx(
                    "flex flex-wrap items-center justify-between gap-3",
                    layout === "list" && "px-4 py-3"
                )}>
                    <div className="text-xs font-medium text-ui-muted">
                        {paginated && (totalPages > 1 ? `${t('pagination.itemCount', { count: itemTotal })} · ${t('pagination.pageOf', { page: safePage, pages: totalPages })}` : t('pagination.itemCount', { count: itemTotal }))}
                    </div>
                    <div className="flex items-center gap-3">
                        {footer}
                        {paginated && totalPages > 1 && (
                            <Pagination
                                currentPage={safePage}
                                totalItems={itemTotal}
                                pageSize={pageSize}
                                onPageChange={changePage}
                            />
                        )}
                    </div>
                </CardFooter>
            )}
        </Card>
    );
}
