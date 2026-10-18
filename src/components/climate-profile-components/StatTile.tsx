import type {ComponentProps} from "react";

import {cn} from "@/lib/utils";

export function StatTile({className, ...props}: ComponentProps<"div">) {
    return (
        <div
            className={cn("flex h-20 overflow-hidden rounded-2xl border border-gray-500 px-5", className)}
            {...props}
        />
    )
}
