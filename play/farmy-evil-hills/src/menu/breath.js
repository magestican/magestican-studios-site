










export function breath(win = window) {
  return new Promise((done) => {
    let over = false;
    const end = () => { if (!over) { over = true; done(); } };
    if (win.requestAnimationFrame) win.requestAnimationFrame(() => win.setTimeout(end, 0));
    win.setTimeout(end, 50);
  });
}
