"use client";

export default function BulkDeleteControls() {
  return null;
}

if (typeof window !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    const selectAll = document.getElementById("select-all-diamonds") as HTMLInputElement | null;
    const checkboxes = document.querySelectorAll(".diamond-checkbox") as NodeListOf<HTMLInputElement>;
    const bulkDeleteBtn = document.getElementById("bulk-delete-btn");
    const bulkDeleteForm = document.getElementById("bulk-delete-form");
    const bulkDeleteSelected = document.getElementById("bulk-delete-selected");

    if (!selectAll || !bulkDeleteBtn || !bulkDeleteForm || !bulkDeleteSelected) return;

    function updateBulkDeleteVisibility() {
      const checkedCount = document.querySelectorAll(".diamond-checkbox:checked").length;
      if (bulkDeleteBtn) {
        (bulkDeleteBtn as HTMLElement).style.display = checkedCount > 0 ? "inline-flex" : "none";
      }
      if (bulkDeleteSelected) {
        (bulkDeleteSelected as HTMLElement).style.display = checkedCount > 0 ? "block" : "none";

        const hiddenInputs = (bulkDeleteSelected as HTMLElement).querySelectorAll(".bulk-delete-id");
        hiddenInputs.forEach(function (input) {
          const cb = document.querySelector('.diamond-checkbox[value="' + input.getAttribute("value") + '"]') as HTMLInputElement | null;
          (input as HTMLInputElement).disabled = !cb || !cb.checked;
        });
      }
    }

    (window as any).updateBulkDeleteVisibility = updateBulkDeleteVisibility;

    selectAll.addEventListener("change", function () {
      checkboxes.forEach(function (cb) {
        cb.checked = selectAll!.checked;
      });
      updateBulkDeleteVisibility();
    });

    checkboxes.forEach(function (cb) {
      cb.addEventListener("change", updateBulkDeleteVisibility);
    });

    bulkDeleteBtn.addEventListener("click", function () {
      const checkedCount = document.querySelectorAll(".diamond-checkbox:checked").length;
      if (confirm("Delete " + checkedCount + " diamond" + (checkedCount > 1 ? "s" : "") + "?")) {
        (bulkDeleteForm as HTMLFormElement).submit();
      }
    });
  });
}
