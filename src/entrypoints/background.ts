export default defineBackground(() => {
  browser.action.onClicked.addListener(openApp);
});

// Clicking the toolbar icon opens Interceptor, or switches to its tab if already open.
async function openApp() {
  const url = browser.runtime.getURL("/app.html");
  const [openTab] = await browser.runtime.getContexts({
    contextTypes: ["TAB"],
    documentUrls: [url],
  });

  if (!openTab) {
    await browser.tabs.create({ url });
    return;
  }

  await browser.tabs.update(openTab.tabId, { active: true });
  await browser.windows.update(openTab.windowId, { focused: true });
}
