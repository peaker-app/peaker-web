"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import { useLocale } from "next-intl";
import type { ComponentProps } from "react";
import { getDirection, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

export const Tabs = (props: ComponentProps<typeof TabsPrimitive.Root>) => {
  const locale = useLocale() as Locale;

  return <TabsPrimitive.Root dir={getDirection(locale)} {...props} />;
};

export const TabsList = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) => (
  <TabsPrimitive.List
    className={cn("flex flex-wrap gap-1 border-b border-border", className)}
    {...props}
  />
);

export const TabsTrigger = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) => (
  <TabsPrimitive.Trigger
    className={cn(
      "-mb-px inline-flex min-h-11 items-center border-b-2 border-transparent px-4 text-sm font-medium text-muted-foreground",
      "outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
      "data-[state=active]:border-primary data-[state=active]:text-foreground",
      className,
    )}
    {...props}
  />
);

export const TabsContent = ({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) => (
  <TabsPrimitive.Content className={cn("pt-4 outline-none", className)} {...props} />
);
