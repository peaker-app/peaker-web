"use client";

import { FlagIcon, LocateIcon, LogInIcon, LogOutIcon, MenuIcon, MountainIcon, TrendingUpIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/Sheet";
import { useSignOut } from "@/hooks/useSignOut";
import { usePathname } from "@/i18n/navigation";
import { useSessionState } from "./HeaderAuthActions";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { NavItem } from "./NavItem";
import { Sidebar } from "./Sidebar";

const exploreLinks = [
  { href: "/peaks", labelKey: "peaks", Icon: MountainIcon },
  { href: "/peaks/nearby", labelKey: "nearby", Icon: LocateIcon },
  { href: "/peaks/most-climbed", labelKey: "mostClimbed", Icon: TrendingUpIcon },
  { href: "/climbers", labelKey: "climbers", Icon: UsersIcon },
  { href: "/clubs", labelKey: "clubs", Icon: FlagIcon },
] as const;

const guestLinks = [
  { href: "/login", labelKey: "signIn", Icon: LogInIcon },
  { href: "/register", labelKey: "signUp", Icon: UserPlusIcon },
] as const;

const headingClass = "px-3 text-lg leading-relaxed font-semibold text-start";

interface SectionProps {
  onNavigate: () => void;
}

const ExploreSection = ({ onNavigate }: SectionProps) => {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const headingId = useId();

  return (
    <section className="flex flex-col gap-1">
      <h2 id={headingId} className={headingClass}>
        {t("explore")}
      </h2>
      <nav aria-labelledby={headingId} className="flex flex-col gap-1">
        {exploreLinks.map(({ href, labelKey, Icon }) => (
          <NavItem key={href} href={href} label={t(labelKey)} Icon={Icon} active={pathname === href} onNavigate={onNavigate} />
        ))}
      </nav>
    </section>
  );
};

const PersonalSection = ({ isAdmin, onNavigate }: SectionProps & { isAdmin: boolean }) => {
  const t = useTranslations("nav");
  const headingId = useId();

  return (
    <section className="flex flex-col gap-1 border-t border-border pt-4">
      <h2 id={headingId} className={headingClass}>
        {t("personal")}
      </h2>
      <Sidebar labelledBy={headingId} isAdmin={isAdmin} onNavigate={onNavigate} />
    </section>
  );
};

const GuestSection = ({ onNavigate }: SectionProps) => {
  const t = useTranslations("nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("account")} className="flex flex-col gap-1 border-t border-border pt-4">
      {guestLinks.map(({ href, labelKey, Icon }) => (
        <NavItem key={href} href={href} label={t(labelKey)} Icon={Icon} active={pathname === href} onNavigate={onNavigate} />
      ))}
    </nav>
  );
};

const SignOutButton = ({ onSignedOut }: { onSignedOut: () => void }) => {
  const t = useTranslations("nav");
  const { signOut, pending } = useSignOut();

  return (
    <Button
      variant="ghost"
      className="w-full justify-start gap-3 px-3 font-normal"
      disabled={pending}
      onClick={() => void signOut().then(onSignedOut)}
    >
      <LogOutIcon aria-hidden className="size-4 shrink-0" />
      {t("signOut")}
    </Button>
  );
};

export const MobileNav = () => {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const { data } = useSessionState();
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("openMenu")}>
          <MenuIcon aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
        <ExploreSection onNavigate={close} />
        {data?.authenticated ? (
          <PersonalSection isAdmin={data.isAdmin} onNavigate={close} />
        ) : (
          <GuestSection onNavigate={close} />
        )}
        <div className="border-t border-border pt-4">
          <LocaleSwitcher />
        </div>
        {data?.authenticated ? <SignOutButton onSignedOut={close} /> : null}
      </SheetContent>
    </Sheet>
  );
};
