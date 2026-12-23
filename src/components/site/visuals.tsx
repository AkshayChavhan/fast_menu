import { DishPhoto } from "@/components/site/DishPhoto";
import { cn } from "@/lib/utils";

// Drawings of the product's own screens. The dishes, prices, descriptions and
// photos are taken from a real menu running on fast_menu.
const PHOTOS =
  "https://gutbiiqwpkxgpuifpznp.supabase.co/storage/v1/object/public/menu-images/ec97e898-f27d-464b-b3dc-7d6df668120c";

export interface Dish {
  name: string;
  price: string;
  text: string;
  photo: string;
  veg: boolean;
}

export const SOUPS: readonly Dish[] = [
  { name: "Cream of Tomato Soup", price: "399", text: "Rich and velvety tomato soup simmered with aromatic herbs and finished with fresh cream", photo: `${PHOTOS}/a1a77df5-dfae-4dc9-8680-3b4ff15e79ef.jpg`, veg: true },
  { name: "Tom Kha (Thai Coconut Soup)", price: "399", text: "Aromatic Thai coconut soup infused with lemongrass, galangal, kaffir lime and mushrooms", photo: `${PHOTOS}/a86bed06-617f-4123-88aa-3d4e01cda19d.jpg`, veg: true },
  { name: "Manchow Soup", price: "399", text: "Spicy and aromatic Indo-Chinese soup with garden vegetables, ginger, garlic and crispy fried noodles", photo: `${PHOTOS}/eab5ead9-717d-4d52-9cd7-29722502afbb.jpg`, veg: true },
  { name: "Veg Wonton Soup", price: "399", text: "Delicate vegetable wontons served in a light, aromatic Asian vegetable broth with ginger, garlic and spring onions", photo: `${PHOTOS}/d10a2f02-61ef-4d84-abec-9dafb3d6da19.jpg`, veg: true },
];

export const BITES: readonly Dish[] = [
  { name: "Jalapeño Cheese Poppers", price: "599", text: "Crispy golden jalapeño and cheese poppers served with a creamy herb dip (8 pcs)", photo: `${PHOTOS}/8ea29d77-b7d3-40e3-95a5-3c3ccbfb003f.jpg`, veg: true },
  { name: "Cheese Chilli Garlic Bread", price: "349", text: "Toasted bread topped with melted cheese, garlic and fresh chilli", photo: `${PHOTOS}/d76beded-4894-490c-93ba-d42ef3c9c698.jpg`, veg: true },
  { name: "Chicken Lollipop", price: "749", text: "Crispy chicken lollipops marinated with aromatic spices, ginger and garlic, served with spicy chilli-garlic dip (8 pcs)", photo: `${PHOTOS}/daa7a301-f175-411e-a31c-fa7d5b981346.jpg`, veg: false },
  { name: "Chicken Seekh Kebab", price: "799", text: "Juicy minced chicken kebabs blended with aromatic spices, ginger, garlic, fresh coriander and green chilli, skewered and char-grilled (6 seekh)", photo: `${PHOTOS}/44d2963f-8b50-4c70-853e-da29dcef2f5d.jpg`, veg: false },
];

export function PhoneMenu({ title, dishes }: { title: string; dishes: readonly Dish[] }) {
  return (
    <div className="phone" role="img" aria-label={`A guest's phone showing the menu section ${title}`}>
      <div className="screen">
        <span className="dim">Table 4</span>
        <strong>{title}</strong>
        {dishes.map((d) => (
          <div key={d.name} className="row">
            <DishPhoto src={d.photo} size={42} />
            <span>
              <b>{d.name}</b>
              <span className="dim">₹{d.price}</span>
            </span>
            <span className="add">Add</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TablesPhone() {
  return (
    <div className="phone" role="img" aria-label="The waiter app's table board">
      <div className="screen">
        <span className="dim">Waiter</span>
        <strong>Tables</strong>
        <div className="tables">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <span key={n} className={cn([2, 5, 9].includes(n) && "busy")}>
              {n}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Ticket({ title, lines, note }: { title: string; lines: readonly string[]; note?: string }) {
  return (
    <div className="ticket">
      <strong>{title}</strong>
      {lines.map((line) => (
        <span key={line}>{line}</span>
      ))}
      {note && <span className="note">{note}</span>}
    </div>
  );
}

// A made-up order code, drawn as a pattern that does not scan.
export function OrderCode() {
  const cells: string[] = [];
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const corner = [[0, 0], [14, 0], [0, 14]].find(
        ([ox, oy]) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7,
      );
      const on = corner
        ? Math.max(Math.abs(x - corner[0] - 3), Math.abs(y - corner[1] - 3)) !== 2
        : (x * 7 + y * 11 + x * y) % 5 < 2;
      if (on) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return (
    <div className="ticket code">
      <strong>Waiting for your waiter</strong>
      <span>Show this to your waiter</span>
      <svg viewBox="0 0 21 21" width="150" height="150" aria-hidden="true">
        <path d={cells.join("")} />
      </svg>
      <span className="letters">K7M2QD</span>
    </div>
  );
}
