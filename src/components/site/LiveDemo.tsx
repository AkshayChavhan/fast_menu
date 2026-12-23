"use client";

import Image from "next/image";
import { useState } from "react";

import { SOUPS } from "@/components/site/visuals";
import { cn } from "@/lib/utils";

// A working sample: change the menu on the left, watch the guest's side follow.
// Nothing is saved or sent anywhere.
const DISHES = [
  { id: "tomato", name: "Tomato soup", price: 220, photo: SOUPS[0].photo },
  { id: "coconut", name: "Coconut soup", price: 260, photo: SOUPS[1].photo },
] as const;

const STEP = 10;

export function LiveDemo() {
  const [dishes, setDishes] = useState(() => DISHES.map((d) => ({ ...d, price: d.price as number, soldOut: false })));
  const [message, setMessage] = useState("Try a price button or a switch.");

  function changePrice(id: string, by: number) {
    const dish = dishes.find((d) => d.id === id)!;
    const price = Math.max(STEP, dish.price + by);
    setDishes(dishes.map((d) => (d.id === id ? { ...d, price } : d)));
    setMessage(`${dish.name} is now ₹${price}.`);
  }

  function toggleSoldOut(id: string) {
    const dish = dishes.find((d) => d.id === id)!;
    setDishes(dishes.map((d) => (d.id === id ? { ...d, soldOut: !d.soldOut } : d)));
    setMessage(dish.soldOut ? `${dish.name} is back on the menu.` : `${dish.name} is marked sold out.`);
  }

  return (
    <div className="demo">
      <div className="demo-phones">
        <div>
          <h3>Your phone</h3>
          <div className="device">
            <div className="pane">
              <p className="pane-title">Change your menu</p>
              {dishes.map((d) => (
                <div key={d.id} className="control">
                  <div className="control-row">
                    <span>{d.name}</span>
                    <span className="stepper">
                      <button type="button" aria-label={`Lower the price of ${d.name}`} onClick={() => changePrice(d.id, -STEP)}>
                        −
                      </button>
                      <b>₹{d.price}</b>
                      <button type="button" aria-label={`Raise the price of ${d.name}`} onClick={() => changePrice(d.id, STEP)}>
                        +
                      </button>
                    </span>
                  </div>
                  <div className="control-row quiet">
                    <span>Sold out today</span>
                    <button
                      type="button"
                      role="switch"
                      className="toggle"
                      aria-checked={d.soldOut}
                      aria-label={`${d.name} sold out today`}
                      onClick={() => toggleSoldOut(d.id)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3>Your guest&apos;s phone</h3>
          <div className="device">
            <div className="pane">
              <p className="pane-title guest">Today&apos;s menu · Table 4</p>
              <div className="guest-cards">
                {dishes.map((d) => (
                  <div key={d.id} data-testid={`guest-${d.id}`} className={cn("guest-card", d.soldOut && "out")}>
                    <span className="photo">
                      <Image
                        src={d.photo}
                        alt={d.name}
                        fill
                        sizes="(max-width: 860px) 45vw, 180px"
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                      {d.soldOut && <span className="badge">Sold out</span>}
                    </span>
                    <span className="name">{d.name}</span>
                    <b>₹{d.price}</b>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="demo-message" role="status">
        {message}
      </p>
      <p className="demo-note">A sample menu. Nothing here is saved.</p>
    </div>
  );
}
