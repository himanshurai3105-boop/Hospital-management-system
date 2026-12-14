import api from "../services/api";

// PDF login token ke saath aati hai, isliye seedha link nahi, blob se kholte hain
const openPdf = async (path, filename) => {
  const res = await api.get(path, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
  const win = window.open(url, "_blank");
  if (!win) {
    // popup block hua to download kara do
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export const openLabPdf = (orderId) => openPdf(`/lab/orders/${orderId}/pdf`, `lab-report-${orderId}.pdf`);

// Doctor ki report ka prescription (QR code ke saath)
export const openRxPdf = (reportId) => openPdf(`/reports/${reportId}/pdf`, `prescription-${reportId}.pdf`);
