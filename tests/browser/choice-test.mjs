export async function choose(p, key, value) {
  const pick = (role, k) =>
    typeof k === "number"
      ? p.getByRole(role).nth(k)
      : p.getByRole(role, { name: k, exact: true });
  await pick("combobox", key).click();
  await pick("option", value).click();
}
