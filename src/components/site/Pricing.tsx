import Link from "next/link";

import {
  COMING_SOON,
  ENTERPRISE,
  PLAN_INCLUDES,
  PLAN_LABELS,
  PLAN_PRICE_LABELS,
  PLAN_TAGLINES,
  PLAN_TERM_LABEL,
  PRICING_EXTRAS,
  PRICING_TERMS,
  type Plan,
} from "@/lib/plans";
import { cn } from "@/lib/utils";

const TIERS: { plan: Plan; lead?: string }[] = [
  { plan: "starter" },
  { plan: "pro", lead: `Everything in ${PLAN_LABELS.starter}, plus:` },
];

export function Plans() {
  return (
    <div className="plans">
      {TIERS.map(({ plan, lead }) => (
        <div key={plan} className={cn("card plan", plan === "pro" && "best")}>
          <h3>{PLAN_LABELS[plan]}</h3>
          <p className="price">
            {PLAN_PRICE_LABELS[plan]}
            <small>/{PLAN_TERM_LABEL}</small>
          </p>
          <p>{PLAN_TAGLINES[plan]}</p>
          {lead && <p className="lead">{lead}</p>}
          <ul className="ticks">
            {PLAN_INCLUDES[plan].map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          <Link href="/signup" className={cn("btn", plan !== "pro" && "ghost")}>
            Get started
          </Link>
        </div>
      ))}
      <div className="card plan">
        <h3>{ENTERPRISE.label}</h3>
        <p className="price">
          {ENTERPRISE.priceLabel}
          <small>/{PLAN_TERM_LABEL}</small>
        </p>
        <p>{ENTERPRISE.tagline}</p>
        <p className="lead">Everything in {PLAN_LABELS.pro}, with:</p>
        <ul className="ticks">
          {ENTERPRISE.includes.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <p className="soon">Coming soon</p>
      </div>
    </div>
  );
}

export function PricingDetails() {
  return (
    <div className="details">
      <div>
        <h4>Extras</h4>
        <dl>
          {PRICING_EXTRAS.map((extra) => (
            <div key={extra.title}>
              <dt>{extra.title}</dt>
              <dd>{extra.detail}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div>
        <h4>Good to know</h4>
        <ul>
          {PRICING_TERMS.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
      </div>
      <div>
        <h4>Coming soon</h4>
        <ul>
          {COMING_SOON.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
