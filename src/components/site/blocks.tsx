import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Banner({ title, text }: { title: string; text: string }) {
  return (
    <div className="banner">
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}

export function Section({
  title,
  text,
  children,
  id,
}: {
  title?: string;
  text?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="band">
      <div className="wrap">
        {title && (
          <div className="head">
            <h2>{title}</h2>
            {text && <p>{text}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Split({
  title,
  text,
  children,
  visual,
  flip,
}: {
  title: string;
  text: string;
  children?: ReactNode;
  visual: ReactNode;
  flip?: boolean;
}) {
  return (
    <section className="band">
      <div className={cn("wrap split", flip && "flip")}>
        <div className="copy">
          <h2>{title}</h2>
          <p>{text}</p>
          {children}
        </div>
        <div className="visual">{visual}</div>
      </div>
    </section>
  );
}

export function Cards({ items, cols = 3 }: { items: readonly (readonly [string, string])[]; cols?: 2 | 3 | 4 }) {
  return (
    <div className={`grid cols-${cols}`}>
      {items.map(([title, text]) => (
        <div key={title} className="card">
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}

// Numbered because the order matters.
export function Steps({ items }: { items: readonly (readonly [string, string])[] }) {
  return (
    <ol className="steps">
      {items.map(([title, text], i) => (
        <li key={title} className="card">
          <span className="num" aria-hidden="true">
            {i + 1}
          </span>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function Ticks({ items }: { items: readonly string[] }) {
  return (
    <ul className="ticks">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function Actions({ pricing = "/pricing" }: { pricing?: string }) {
  return (
    <div className="actions">
      <Link href="/signup" className="btn">
        Get started
      </Link>
      <Link href={pricing} className="btn ghost">
        See pricing
      </Link>
    </div>
  );
}

export function Closing({ title, pricing }: { title: string; pricing?: string }) {
  return (
    <section className="band closing">
      <div className="wrap">
        <h2>{title}</h2>
        <p>Build your menu first. Choose a plan when you are ready to publish it.</p>
        <Actions pricing={pricing} />
      </div>
    </section>
  );
}
