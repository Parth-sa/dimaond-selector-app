"use client";

export default function DiamondFilters() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `
          (function() {
            var searchInput, filterShape, filterColor, filterClarity, filterCertificate, applyBtn, tableBody;

            function init() {
              searchInput = document.getElementById('diamond-search');
              filterShape = document.getElementById('filter-shape');
              filterColor = document.getElementById('filter-color');
              filterClarity = document.getElementById('filter-clarity');
              filterCertificate = document.getElementById('filter-certificate');
              applyBtn = document.getElementById('apply-filters-btn');
              tableBody = document.getElementById('diamond-table-body');

              if (!tableBody) { setTimeout(init, 100); return; }

              var rows = Array.from(tableBody.querySelectorAll('tr[data-diamond-id]'));
              if (rows.length === 0) return;

              console.log('[Diamond Filters] Ready:', rows.length, 'rows');

              if (applyBtn) {
                applyBtn.addEventListener('click', function() {
                  var searchTerm = (searchInput ? searchInput.value : '').toLowerCase().trim();
                  var shapeVal = filterShape ? filterShape.value.toLowerCase() : '';
                  var colorVal = filterColor ? filterColor.value.toLowerCase() : '';
                  var clarityVal = filterClarity ? filterClarity.value.toLowerCase() : '';
                  var certVal = filterCertificate ? filterCertificate.value.toLowerCase() : '';

                  var visibleCount = 0;
                  rows.forEach(function(row) {
                    var title = (row.getAttribute('data-title') || '').toLowerCase();
                    var shape = (row.getAttribute('data-shape') || '').toLowerCase();
                    var color = (row.getAttribute('data-color') || '').toLowerCase();
                    var clarity = (row.getAttribute('data-clarity') || '').toLowerCase();
                    var cert = (row.getAttribute('data-certificate') || '').toLowerCase();

                    var match = (!searchTerm || title.indexOf(searchTerm) !== -1) &&
                                (!shapeVal || shape === shapeVal) &&
                                (!colorVal || color === colorVal) &&
                                (!clarityVal || clarity === clarityVal) &&
                                (!certVal || cert === certVal);

                    row.style.display = match ? '' : 'none';
                    if (match) visibleCount++;
                  });

                  // Update count display
                  var countEl = document.getElementById('filtered-count');
                  if (countEl) {
                    var totalEl = document.getElementById('total-count');
                    if (totalEl) {
                      var total = totalEl.textContent || '0';
                      countEl.textContent = visibleCount + ' of ' + total;
                    }
                  }

                  console.log('[Diamond Filters] Applied:', visibleCount, 'visible');
                });
                console.log('[Diamond Filters] Button listener attached');
              }
            }

            if (document.readyState === 'loading') {
              document.addEventListener('DOMContentLoaded', function() { setTimeout(init, 100); });
            } else {
              setTimeout(init, 100);
            }
          })();
        `,
      }}
    />
  );
}
