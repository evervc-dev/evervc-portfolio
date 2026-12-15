/** "Ever Samuel Vásquez Canales" → first "Ever" (saludo) y short "Ever Vásquez" (títulos, OG, footer). */
export function nameParts(fullName = "") {
  const w = fullName.trim().split(/\s+/).filter(Boolean);
  // Nombre hispano completo (2 nombres + 2 apellidos): nombre + primer apellido
  const short = w.length >= 4 ? `${w[0]} ${w[2]}` : w.slice(0, 2).join(" ");
  return { first: w[0] ?? "", short };
}
