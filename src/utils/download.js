// download.js: saves or previews a file returned by the API (attachments, CSV export).

function getFileName(response) {
  const header = (response.headers && response.headers["content-disposition"]) || "";
  const match = header.match(/filename="?([^";]+)"?/i);
  return match ? match[1] : "download";
}

export function saveFile(response) {
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = getFileName(response);
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function openFile(response) {
  const url = URL.createObjectURL(response.data);
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
