// download.js: saves a file that came from the API (attachments, CSV export) to the user's computer.
// Used by the apply wizard, the application detail page and the admin review pages.

// The server sends the file name in the "Content-Disposition" header, for example:
//   attachment; filename="report.csv"
//   attachment; filename*=UTF-8''%D8%B5%D9%88%D8%B1%D8%A9.pdf   (Arabic names are encoded)
export function getFileName(response) {
  const header = response.headers["content-disposition"] || "";
  // filename*=UTF-8''<encoded name>  -> decode it
  const encodedMatch = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (encodedMatch) {
    return decodeURIComponent(encodedMatch[1]).replace(/[/\\]/g, "_");
  }
  // filename="name" or filename=name  -> take the name between the quotes or up to ";"
  const plainMatch = header.match(/filename="?([^";]+)"?/i);
  if (plainMatch) {
    return plainMatch[1].replace(/[/\\]/g, "_");
  }
  return "download";
}

// Makes the browser download the file by clicking a temporary hidden link.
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

// Opens the file (for example an image or a PDF) in a new browser tab.
export function openFile(response) {
  const url = URL.createObjectURL(response.data);
  window.open(url, "_blank", "noopener");
  // Give the new tab time to load the file before we free the memory.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
