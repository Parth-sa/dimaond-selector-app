export function run(input) {
  const ops = [];
  for (const line of input.cart.lines) {
    const attr = line.attributes.find(a => a.key === "Diamond Total Price");
    if (!attr || !attr.value) continue;
    const price = parseFloat(attr.value.replace(/[^0-9.-]/g, ""));
    if (!isFinite(price)) continue;
    ops.push({
      lineUpdate: {
        cartLineId: line.id,
        price: { adjustment: { fixedPricePerUnit: { amount: price.toFixed(2) } } }
      }
    });
  }
  return { operations: ops };
}
