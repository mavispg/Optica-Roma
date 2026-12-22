// ==========================================
// SUPABASE CONFIGURATION
// ==========================================
const supabaseUrl = 'https://xiqeltihgqjunvziesdj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhpcWVsdGloZ3FqdW52emllc2RqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMwODcwOTUsImV4cCI6MjA4ODY2MzA5NX0.4pGisTZXFBk8VPIkvcPHqgAtD284fiPd1yJbxJYg0Lw';
const _supabase = supabase.createClient(supabaseUrl, supabaseKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});

// Fetch and render latest N sales for dashboard
async function fetchLatestSales(limit = 5) {
    try {
        // Try ordering by created_at first
        let { data, error } = await _supabase
            .from('ventas')
            .select(`codigo_venta, fecha, monto_total, adelanto, saldo, datos_compra, vendedora, metodo_pago, es_garantia, garantia_nota_origen, garantia_laboratorio, garantia_motivo, garantia_costo, clientes (nombre)`)
            .order('created_at', { ascending: false })
            .limit(limit);

        // Fallback ordering by codigo_venta if created_at not available
        if (error || !data || data.length === 0) {
            const res = await _supabase
                .from('ventas')
                .select(`codigo_venta, fecha, monto_total, adelanto, saldo, datos_compra, vendedora, metodo_pago, es_garantia, garantia_nota_origen, garantia_laboratorio, garantia_motivo, garantia_costo, clientes (nombre)`)
                .order('codigo_venta', { ascending: false })
                .limit(limit);
            data = res.data;
            error = res.error;
        }

        if (error) throw error;

        renderLatestSales(data || []);
    } catch (err) {
        console.error('Error fetching latest sales:', err);
        const list = document.getElementById('latestSalesList');
        if (list) list.innerHTML = `<div class="empty-latest">Error cargando últimas ventas</div>`;
    }
}

function renderLatestSales(sales) {
    const list = document.getElementById('latestSalesList');
    if (!list) return;
    if (!sales || sales.length === 0) {
        list.innerHTML = `<div class="empty-latest">No se encontraron ventas recientes.</div>`;
        return;
    }

    list.innerHTML = '';
    sales.forEach(s => {
        const item = document.createElement('div');
        item.className = 'latest-sale-item';
        const cliente = s.clientes?.nombre || 'N/A';
        const codigo = s.codigo_venta || '';
        const fecha = s.fecha || '';
        const total = formatCurrency((s.monto_total || 0).toString());
        const metodo = s.metodo_pago || '';

        // Build a compact HTML summary
        item.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
                <div style="flex:1;">
                    <div style="font-weight:700;">${codigo}${getWarrantyBadge(s)} — ${cliente}</div>
                    <div style="font-size:0.85rem; color:#555; margin-top:6px;">${formatPurchaseDataForDisplay(s.datos_compra || '')}${getWarrantyDetail(s)}</div>
                </div>
                <div style="text-align:right; min-width:160px;">
                    <div style="font-weight:700;">${total}</div>
                    <div style="font-size:0.85rem; color:#2d8f57; margin-top:6px;">${metodo}</div>
                    <div style="font-size:0.75rem; color:#888;">${fecha}</div>
                </div>
            </div>
        `;

        list.appendChild(item);
    });
}



/* ==========================================
   CUSTOM NOTIFICATION & DIALOG SYSTEM
   ========================================== */

const customDialog = document.getElementById('customDialog');
const dialogMessage = document.getElementById('customDialogMessage');
const dialogConfirmBtn = document.getElementById('customDialogConfirm');
const dialogCancelBtn = document.getElementById('customDialogCancel');

/**
 * Muestra una alerta personalizada (estilo Alert)
 */
function showCustomAlert(message, title = 'OPTICA ROMA') {
    return new Promise((resolve) => {
        const titleEl = document.getElementById('customDialogTitle');
        if(titleEl) titleEl.innerText = title;
        if(dialogMessage) dialogMessage.innerText = message;
        
        if(dialogCancelBtn) dialogCancelBtn.style.display = 'none'; 
        if(dialogConfirmBtn) {
            dialogConfirmBtn.innerText = 'Entendido';
            dialogConfirmBtn.classList.remove('danger');
        }
        
        if(customDialog) customDialog.style.display = 'flex';
        document.body.classList.add('modal-open');

        const handleConfirm = () => {
            closeCustomDialog();
            dialogConfirmBtn.removeEventListener('click', handleConfirm);
            resolve(true);
        };

        if(dialogConfirmBtn) dialogConfirmBtn.addEventListener('click', handleConfirm);
    });
}

/**
 * Muestra una confirmación personalizada (estilo Confirm)
 */
function showCustomConfirm(message, options = {}) {
    const { 
        title = 'AVISO DEL SISTEMA', 
        confirmText = 'Continuar', 
        cancelText = 'Cancelar', 
        isDanger = false 
    } = options;

    return new Promise((resolve) => {
        const titleEl = document.getElementById('customDialogTitle');
        if(titleEl) titleEl.innerText = title;
        if(dialogMessage) dialogMessage.innerText = message;
        
        if(dialogCancelBtn) {
            dialogCancelBtn.style.display = 'block';
            dialogCancelBtn.innerText = cancelText;
        }
        
        if(dialogConfirmBtn) {
            dialogConfirmBtn.innerText = confirmText;
            if (isDanger) {
                dialogConfirmBtn.classList.add('danger');
            } else {
                dialogConfirmBtn.classList.remove('danger');
            }
        }
        
        if(customDialog) customDialog.style.display = 'flex';
        document.body.classList.add('modal-open');

        const onConfirm = () => {
            cleanup();
            resolve(true);
        };

        const onCancel = () => {
            cleanup();
            resolve(false);
        };

        const cleanup = () => {
            closeCustomDialog();
            if(dialogConfirmBtn) dialogConfirmBtn.removeEventListener('click', onConfirm);
            if(dialogCancelBtn) dialogCancelBtn.removeEventListener('click', onCancel);
        };

        if(dialogConfirmBtn) dialogConfirmBtn.addEventListener('click', onConfirm);
        if(dialogCancelBtn) dialogCancelBtn.addEventListener('click', onCancel);
    });
}

function closeCustomDialog() {
    if(customDialog) customDialog.style.display = 'none';
    document.body.classList.remove('modal-open');
}

// Sidebar Toggle
let sidebar = document.querySelector(".sidebar");
let sidebarBtn = document.querySelector(".sidebarBtn");

const menuOverlay = document.querySelector(".menu-overlay");

sidebarBtn.addEventListener("click", ()=>{
  sidebar.classList.toggle("active");
  if(menuOverlay) menuOverlay.classList.toggle("active");
});

// Mobile Close Button Logic
const mobileCloseBtn = document.getElementById('mobileCloseBtn');
if(mobileCloseBtn) {
    mobileCloseBtn.addEventListener('click', () => {
        sidebar.classList.remove('active');
        if(menuOverlay) menuOverlay.classList.remove("active");
    });
}

// Close when clicking overlay
if(menuOverlay) {
    menuOverlay.addEventListener('click', () => {
        sidebar.classList.remove('active');
        menuOverlay.classList.remove("active");
    });
}

// No need to change icon if it's just opening/closing drawer style
// function menuBtnChange() {
//  if(sidebar.classList.contains("active")){
//    sidebarBtn.classList.replace("bx-menu", "bx-menu-alt-right");
//  }else {
//    sidebarBtn.classList.replace("bx-menu-alt-right", "bx-menu");
//  }
// }

// FORMAT CURRENCY HELPER
function formatCurrency(value) {
    if (!value) return '';
    let numberVal = parseFloat(value.replace(/[^0-9.-]+/g,""));
    if (isNaN(numberVal)) return value;
    return "S/. " + numberVal.toFixed(2);
}

// HELPER: Get local YYYY-MM-DD string
function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ==========================================
// HELPER: Format Purchase Data for Display
// ==========================================

function formatPurchaseDataForDisplay(dataString) {
    if (!dataString || dataString === 'Consulta') {
        return '<span class="purchase-data-item">Consulta</span>';
    }
    
    let parts = [];
    if (dataString.includes('|')) {
        parts = dataString.split('|').map(p => p.trim());
    } else {
        parts = dataString.split(' , ').map(p => p.trim());
    }
    
    let html = '<div class="purchase-data">';
    
    if (dataString.includes('|')) {
        const isNewFormat = parts.length >= 7;

        if (parts[0]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Luna:</span>${parts[0]}</span>`;
        if (parts[1]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Medida:</span>${parts[1]}</span>`;

        if (isNewFormat) {
            if (parts[2]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Laboratorio:</span>${parts[2]}</span>`;
            if (parts[3]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Montura:</span>${parts[3]}</span>`;
            if (parts[4]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Consulta:</span>${parts[4]}</span>`;
            if (parts[5]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Otros:</span>${parts[5]}</span>`;
            if (parts[6]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Vendedora:</span>${parts[6]}</span>`;
        } else {
            if (parts[2]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Montura:</span>${parts[2]}</span>`;
            if (parts[3]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Consulta:</span>${parts[3]}</span>`;
            if (parts[4]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Otros:</span>${parts[4]}</span>`;
            if (parts[5]) html += `<span class="purchase-data-item"><span class="purchase-data-label">Vendedora:</span>${parts[5]}</span>`;
        }
    } else {
        if (parts.length === 1) {
            html += `<span class="purchase-data-item">${parts[0]}</span>`;
        } else if (parts.length === 2) {
            html += `<span class="purchase-data-item"><span class="purchase-data-label">Luna:</span>${parts[0]}</span>`;
            html += `<span class="purchase-data-item"><span class="purchase-data-label">Medida:</span>${parts[1]}</span>`;
        } else if (parts.length >= 3) {
            html += `<span class="purchase-data-item"><span class="purchase-data-label">Luna:</span>${parts[0]}</span>`;
            html += `<span class="purchase-data-item"><span class="purchase-data-label">Medida:</span>${parts[1]}</span>`;
            html += `<span class="purchase-data-item"><span class="purchase-data-label">Montura:</span>${parts[2]}</span>`;
        }
    }
    
    html += '</div>';
    return html;
}

// ==========================================
// HELPER: Format Payment Method Badge
// ==========================================
// Helper to format payment method badge (Supports split payments)
function formatPaymentMethodBadge(method) {
    if (!method) return '<span class="status-badge status-pending">N/A</span>';
    
    const getIcon = (type) => {
        type = type.toLowerCase();
        if (type.includes('efectivo')) return "<i class='bx bx-money' style='margin-right:5px;'></i>";
        if (type.includes('yape') || type.includes('plin') || type.includes('transferencia')) return "<i class='bx bx-transfer' style='margin-right:5px;'></i>";
        if (type.includes('tarjeta') || type.includes('visa')) return "<i class='bx bx-credit-card' style='margin-right:5px;'></i>";
        return "";
    };

    // Check if it's a split payment (e.g., "Efectivo:50|Yape:30")
    if (method.includes('|')) {
        const parts = method.split('|');
        const badgesHtml = parts.map(part => {
            const [name, amount] = part.split(':');
            const type = name.toLowerCase();
            const colorClass = (type === 'efectivo') ? 'efectivo' : (type === 'yape' ? 'yape' : 'visa');
            const displayAmount = amount ? `S/. ${parseFloat(amount).toFixed(2)}` : '';
            return `
                <span class="payment-badge payment-${colorClass}" style="margin-bottom: 4px; display: flex; flex-direction: column; align-items: flex-start; width: fit-content; padding: 4px 8px; line-height: 1;">
                    <div style="display: flex; align-items: center; gap: 4px; font-weight: 600;">
                        ${getIcon(name)}<span>${name}</span>
                    </div>
                    <span style="font-size: 10px; font-weight: 700; opacity: 0.9; margin-top: 2px; margin-left: 18px;">${displayAmount}</span>
                </span>`;
        }).join('');
        return `<div class="payment-stack" style="display: flex; flex-direction: column; align-items: flex-start;">${badgesHtml}</div>`;
    }

    // Standard single payment
    const type = method.toLowerCase();
    const colorClass = (type === 'efectivo') ? 'efectivo' : (type === 'yape' ? 'yape' : 'visa');
    return `<span class="payment-badge payment-${colorClass}" style="display: flex; align-items: center;">${getIcon(method)}${method}</span>`;
}


// SPA Navigation
const navLinks = document.querySelectorAll('.nav-link'); // Select all nav-links (including nested ones)
const sections = document.querySelectorAll('.content-section');

navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        // Only prevent default if it's a link meant for navigation within the page
        if(this.getAttribute('data-target')) {
            e.preventDefault();
            
            // Remove active from all
            navLinks.forEach(nav => nav.classList.remove('active'));
            
            // Add active to clicked
            this.classList.add('active');
            
            // If it's a sub-link, maybe ensure parent is active?
            // For now, simple behavior:
            
            const targetId = this.getAttribute('data-target');
            
            sections.forEach(section => {
                section.classList.remove('active');
            });
            
            const targetSection = document.getElementById(targetId);
            if(targetSection) {
                targetSection.classList.add('active');
            }
        }
    });
});

// Modal & Product Logic
const modal = document.getElementById('addModal');
const btnAdd = document.getElementById('btnAddLunal');
const closeBtn = document.querySelector('.close-btn');
const addForm = document.getElementById('addForm');
const tableBody = document.querySelector('#lunasTable tbody');
let isEditing = false;
let currentEditRow = null;



// Open Modal (Lunas) - Updated to populate dropdown
if(btnAdd) {
    btnAdd.addEventListener('click', () => {
        isEditing = false;
        currentEditRow = null;
        addForm.reset();
        document.getElementById('l_date').value = getLocalDateString();
        document.querySelector('#addModal h2').innerText = 'Agregar Nueva Luna';
        updateProviderDropdown();
        modal.style.display = 'block';
    });
}

// LABORATORIES DATA MANAGEMENT
let laboratories = [];
const storedLaboratories = localStorage.getItem('optica_laboratories');
if (storedLaboratories) {
    try {
        const parsed = JSON.parse(storedLaboratories);
        if (Array.isArray(parsed)) {
            laboratories = parsed;
        }
    } catch (error) {
        console.error('Error parsing stored laboratories:', error);
    }
}

function saveLaboratories() {
    localStorage.setItem('optica_laboratories', JSON.stringify(laboratories));
}

// Function to populate Laboratory Dropdown (datalist)
function updateProviderDropdown() {
    const datalist = document.getElementById('laboratoryOptions');
    if(!datalist) return;
    
    datalist.innerHTML = '';
    
    laboratories.forEach(lab => {
        const option = document.createElement('option');
        option.value = lab;
        datalist.appendChild(option);
    });
}

// Close Modal
if(closeBtn) {
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
}

// Close outside click
window.addEventListener('click', (e) => {
    if (e.target == modal) {
        modal.style.display = 'none';
    }
});

// Add New Product (Luna)
if(addForm) {
    addForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const code = document.getElementById('code').value;
        const name = document.getElementById('name').value;
        const laboratory = document.getElementById('laboratoryInput').value;
        const measure = document.getElementById('measure').value;
        const buyPrice = parseFloat(document.getElementById('buyPrice').value) || 0;
        const sellPrice = parseFloat(document.getElementById('sellPrice').value) || 0;
        const date = document.getElementById('l_date').value;

        try {
            let savedId = null;

            if (isEditing && currentEditRow) {
                const id = currentEditRow.getAttribute('data-id');
                const { error } = await _supabase
                    .from('lunas')
                    .update({
                        codigo: code,
                        nombre: name,
                        laboratorio: laboratory,
                        medida: measure,
                        precio_compra: buyPrice,
                        precio_venta: sellPrice,
                        fecha: date
                    })
                    .eq('id', id);

                if (error) throw error;
                savedId = id;
            } else {
                const { data, error } = await _supabase
                    .from('lunas')
                    .insert([{
                        codigo: code,
                        nombre: name,
                        laboratorio: laboratory,
                        medida: measure,
                        precio_compra: buyPrice,
                        precio_venta: sellPrice,
                        fecha: date
                    }])
                    .select('id')
                    .single();

                if (error) throw error;
                savedId = data?.id;
            }

            if (tableBody) {
                if (isEditing && currentEditRow && savedId) {
                    const row = currentEditRow;
                    row.setAttribute('data-id', savedId);
                    row.innerHTML = `
                        <td>${code}</td>
                        <td>${name}</td>
                        <td>${laboratory || ''}</td>
                        <td>${measure || ''}</td>
                        <td>${formatCurrency(buyPrice?.toString() || '0')}</td>
                        <td>${formatCurrency(sellPrice?.toString() || '0')}</td>
                        <td>${date}</td>
                        <td class="actions-cell">
                            <div class="actions-wrapper">
                                <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                                <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                            </div>
                        </td>
                    `;
                } else if (savedId) {
                    const newRow = document.createElement('tr');
                    newRow.setAttribute('data-id', savedId);
                    newRow.innerHTML = `
                        <td>${code}</td>
                        <td>${name}</td>
                        <td>${laboratory || ''}</td>
                        <td>${measure || ''}</td>
                        <td>${formatCurrency(buyPrice?.toString() || '0')}</td>
                        <td>${formatCurrency(sellPrice?.toString() || '0')}</td>
                        <td>${date}</td>
                        <td class="actions-cell">
                            <div class="actions-wrapper">
                                <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                                <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                            </div>
                        </td>
                    `;
                    tableBody.appendChild(newRow);
                }
            }

            addForm.reset();
            modal.style.display = 'none';
            isEditing = false;
            currentEditRow = null;
        } catch (error) {
            console.error('Error saving luna:', error);
            await showCustomAlert('Error al guardar: ' + error.message, 'ERROR DE GUARDADO');
        }
    });
}

// Fetch Lunas from Supabase
async function fetchLunas() {
    try {
        const data = [];
        const pageSize = 1000;
        let offset = 0;
        while (true) {
            const { data: page, error } = await _supabase
                .from('lunas')
                .select('*')
                .order('codigo', { ascending: true })
                .range(offset, offset + pageSize - 1);

            if (error) throw error;
            data.push(...(page || []));
            if (!page || page.length < pageSize) break;
            offset += pageSize;
        }

        if (tableBody) {
            const fragment = document.createDocumentFragment();
            data.forEach(luna => {
                const newRow = document.createElement('tr');
                newRow.setAttribute('data-id', luna.id);
                newRow.innerHTML = `
                    <td>${luna.codigo}</td>
                    <td>${luna.nombre}</td>
                    <td>${luna.laboratorio || ''}</td>
                    <td>${luna.medida || ''}</td>
                    <td>${luna.precio_compra == null ? '—' : formatCurrency(luna.precio_compra.toString())}</td>
                    <td>${luna.precio_venta == null ? '—' : formatCurrency(luna.precio_venta.toString())}</td>
                    <td>${luna.fecha}</td>
                    <td class="actions-cell">
                        <div class="actions-wrapper">
                            <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                            <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                        </div>
                    </td>
                `;
                fragment.appendChild(newRow);
            });
            tableBody.innerHTML = '';
            tableBody.appendChild(fragment);
        }
    } catch (error) {
        console.error('Error fetching lunas:', error);
    }
}

// Delete & Edit Logic (Event Delegation)
if(tableBody) {
    tableBody.addEventListener('click', async (e) => {
        // Delete
        if(e.target.closest('.delete-btn')) {
            if(await showCustomConfirm('¿Estás seguro de eliminar este producto?', { title: 'ELIMINAR PRODUCTO', confirmText: 'Eliminar', isDanger: true })) {
                const row = e.target.closest('tr');
                const id = row.getAttribute('data-id');
                
                try {
                    const { error } = await _supabase
                        .from('lunas')
                        .delete()
                        .eq('id', id);

                    if (error) throw error;
                    row.remove();
                } catch (error) {
                    console.error('Error deleting luna:', error);
                    await showCustomAlert('Error al eliminar');
                }
            }
        }
        
        // Edit
        if(e.target.closest('.edit-btn')) {
            const row = e.target.closest('tr');
            const cells = row.getElementsByTagName('td');
            
            // Populate Form
            document.getElementById('code').value = cells[0].innerText;
            document.getElementById('name').value = cells[1].innerText;
            
            updateProviderDropdown(); // Ensure options are there before setting value
            document.getElementById('laboratoryInput').value = cells[2].innerText;
            
            document.getElementById('measure').value = cells[3].innerText;
            
            // Strip currency symbol for input
            document.getElementById('buyPrice').value = cells[4].innerText.replace('S/. ', '');
            document.getElementById('sellPrice').value = cells[5].innerText.replace('S/. ', '');
            document.getElementById('l_date').value = cells[6].innerText;

            
            // Set Edit Mode
            isEditing = true;
            currentEditRow = row;
            document.querySelector('#addModal h2').innerText = 'Editar Luna';
            modal.style.display = 'block';
        }

    });
}

const tableFilterJobs = new WeakMap();
const tablePaginationStates = new Map();

function getTablePaginationPages(currentPage, totalPages) {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, '…', totalPages];
    if (currentPage >= totalPages - 3) {
        return [1, '…', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [1, '…', currentPage - 1, currentPage, currentPage + 1, '…', totalPages];
}

function refreshTablePagination(tableBody, resetPage = false) {
    const state = tablePaginationStates.get(tableBody);
    if (!state) return;

    const rows = Array.from(tableBody.rows).filter(row => !row.hasAttribute('data-pagination-empty'));
    rows.forEach(row => {
        if (row.dataset.paginationMatch === undefined) {
            row.dataset.paginationMatch = row.style.display === 'none' ? 'false' : 'true';
        }
    });

    if (resetPage) state.page = 1;
    const matchingRows = rows.filter(row => row.dataset.paginationMatch !== 'false');
    const totalPages = Math.max(1, Math.ceil(matchingRows.length / state.pageSize));
    state.page = Math.min(Math.max(state.page, 1), totalPages);

    const pageStart = (state.page - 1) * state.pageSize;
    rows.forEach(row => { row.style.display = 'none'; });
    matchingRows.slice(pageStart, pageStart + state.pageSize).forEach(row => { row.style.display = ''; });

    const isNeeded = rows.length > 10;
    state.container.hidden = !isNeeded;
    if (!isNeeded) return;

    const rangeLabel = matchingRows.length
        ? `Mostrando ${pageStart + 1}–${Math.min(pageStart + state.pageSize, matchingRows.length)} de ${matchingRows.length}`
        : 'No hay registros que coincidan';
    const pageButtons = getTablePaginationPages(state.page, totalPages).map(page => {
        if (page === '…') return '<span class="table-page-ellipsis" aria-hidden="true">…</span>';
        return `<button type="button" class="table-page-number${page === state.page ? ' is-active' : ''}" data-page="${page}" aria-label="Ir a la página ${page}"${page === state.page ? ' aria-current="page"' : ''}>${page}</button>`;
    }).join('');

    state.container.innerHTML = `
        <div class="table-pagination-summary">
            <label>Filas por página
                <select class="table-page-size" aria-label="Filas por página">
                    <option value="10"${state.pageSize === 10 ? ' selected' : ''}>10</option>
                    <option value="15"${state.pageSize === 15 ? ' selected' : ''}>15</option>
                </select>
            </label>
            <span class="table-page-range" aria-live="polite">${rangeLabel}</span>
        </div>
        <nav class="table-page-navigation" aria-label="Paginación de tabla">
            <button type="button" class="table-page-arrow" data-page="${state.page - 1}" aria-label="Página anterior"${state.page <= 1 ? ' disabled' : ''}>‹</button>
            ${pageButtons}
            <button type="button" class="table-page-arrow" data-page="${state.page + 1}" aria-label="Página siguiente"${state.page >= totalPages ? ' disabled' : ''}>›</button>
        </nav>`;
}

function initializeTablePagination(tableBodies) {
    tableBodies.filter(Boolean).forEach(tableBody => {
        const whiteBox = tableBody.closest('.white-box');
        if (!whiteBox || tablePaginationStates.has(tableBody)) return;

        const container = document.createElement('div');
        container.className = 'table-pagination';
        container.hidden = true;
        whiteBox.insertAdjacentElement('afterend', container);

        const state = { page: 1, pageSize: 10, container };
        tablePaginationStates.set(tableBody, state);
        container.addEventListener('click', event => {
            const button = event.target.closest('button[data-page]');
            if (!button || button.disabled) return;
            state.page = Number(button.dataset.page) || 1;
            refreshTablePagination(tableBody);
        });
        container.addEventListener('change', event => {
            if (!event.target.matches('.table-page-size')) return;
            state.pageSize = Number(event.target.value) === 15 ? 15 : 10;
            state.page = 1;
            refreshTablePagination(tableBody);
        });

        new MutationObserver(() => refreshTablePagination(tableBody))
            .observe(tableBody, { childList: true });
        refreshTablePagination(tableBody);
    });
}

function filterTableRowsInBatches(tableBody, shouldShowRow) {
    const jobId = (tableFilterJobs.get(tableBody) || 0) + 1;
    tableFilterJobs.set(tableBody, jobId);
    const paginationState = tablePaginationStates.get(tableBody);
    if (paginationState) paginationState.page = 1;

    const rows = Array.from(tableBody.rows);
    let index = 0;
    const batchSize = 250;

    function processBatch() {
        if (tableFilterJobs.get(tableBody) !== jobId) return;

        const end = Math.min(index + batchSize, rows.length);
        for (; index < end; index++) {
            const isMatch = shouldShowRow(rows[index]);
            rows[index].dataset.paginationMatch = String(isMatch);
            rows[index].style.display = isMatch ? '' : 'none';
        }

        if (index < rows.length) requestAnimationFrame(processBatch);
        else refreshTablePagination(tableBody);
    }

    requestAnimationFrame(processBatch);
}

// Search Logic (optimized): use `input` + debounce + per-row cached searchable text
const searchInput = document.getElementById('searchInput');
if (searchInput && tableBody) {
    let searchTimer = null;

    function filterLunasTable(value) {
        const filter = (value || '').trim().toLowerCase();
        filterTableRowsInBatches(tableBody, row => {
            // Cache a combined lowercased text for the row to avoid repeated DOM reads
            let text = row.dataset.searchText;
            if (!text) {
                const cells = row.getElementsByTagName('td');
                const parts = [];
                for (let j = 0; j < cells.length - 1; j++) { // exclude actions cell
                    if (cells[j]) parts.push(cells[j].innerText.toLowerCase());
                }
                text = parts.join(' ');
                row.dataset.searchText = text;
            }
            return filter === '' || text.indexOf(filter) > -1;
        });
    }

    // Debounce input so heavy filtering doesn't run on every keystroke when typing fast
    searchInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        const val = this.value;
        searchTimer = setTimeout(() => filterLunasTable(val), 300);
    });

    // If you want immediate feedback on Enter, you can also listen keydown for Enter
    searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            clearTimeout(searchTimer);
            filterLunasTable(this.value);
        }
    });
}

// Dropdown Menu Link Logic
const iocnLinks = document.querySelectorAll(".iocn-link");
iocnLinks.forEach(link => {
    link.addEventListener("click", (e) => {
        e.preventDefault(); // Prevent default anchor behavior
        let arrowParent = link.parentElement; 
        arrowParent.classList.toggle("showMenu");
    });
});

// Logic for Monturas Section

const modalMontura = document.getElementById('addMonturaModal');
const btnAddMontura = document.getElementById('btnAddMontura');
const closeBtnMontura = document.querySelector('.montura-close');
const addFormMontura = document.getElementById('addMonturaForm');
const tableBodyMonturas = document.querySelector('#monturasTable tbody');
let isEditingMontura = false;
let currentEditRowMontura = null;

// Helper: Get Next Montura Code (queries Supabase directly)
async function getNextMonturaCode() {
    try {
        const { data, error } = await _supabase
            .from('monturas')
            .select('codigo')
            .order('codigo', { ascending: false })
            .limit(1);
        if (error || !data || data.length === 0) return '001';
        const maxNum = parseInt(data[0].codigo) || 0;
        return (maxNum + 1).toString().padStart(3, '0');
    } catch {
        return '001';
    }
}


// Open Modal Montura
if(btnAddMontura) {
    btnAddMontura.addEventListener('click', async () => {
        isEditingMontura = false;
        currentEditRowMontura = null;
        addFormMontura.reset();
        
        // Auto-generate Code from Supabase
        document.getElementById('m_code').value = await getNextMonturaCode();
        
        // Reset stock fields
        document.getElementById('m_stock').value = '';
        document.getElementById('m_stock_available').value = '';
        
        document.querySelector('#addMonturaModal h2').innerText = 'Agregar Nueva Montura';
        modalMontura.style.display = 'block';
    });
}

// Sync Initial Stock to Available Stock when creating NEW montura
const mStockInput = document.getElementById('m_stock');
const mStockAvailInput = document.getElementById('m_stock_available');
if (mStockInput && mStockAvailInput) {
    mStockInput.addEventListener('input', () => {
        if (!isEditingMontura) {
            mStockAvailInput.value = mStockInput.value;
        }
    });
}

// Close Modal Montura
if(closeBtnMontura) {
    closeBtnMontura.addEventListener('click', () => {
        modalMontura.style.display = 'none';
    });
}

// Close outside click (Already covered by global listener, but specific check)
window.addEventListener('click', (e) => {
    if (e.target == modalMontura) {
        modalMontura.style.display = 'none';
    }
});

// Add New Montura
if(addFormMontura) {
    addFormMontura.addEventListener('submit', async (e) => {
        e.preventDefault();

        const code = document.getElementById('m_code').value;
        const name = document.getElementById('m_name').value;
        const stockTotal = parseInt(document.getElementById('m_stock').value) || 0;
        const stockAvail = parseInt(document.getElementById('m_stock_available').value) || 0;
        const sellPrice = parseFloat(document.getElementById('m_sell_price').value) || 0;

        try {
            let savedId = null;

            if (isEditingMontura && currentEditRowMontura) {
                const id = currentEditRowMontura.getAttribute('data-id');
                const { error } = await _supabase
                    .from('monturas')
                    .update({
                        codigo: code,
                        nombre: name,
                        stock_total: stockTotal,
                        stock_disponible: stockAvail,
                        precio_venta: sellPrice
                    })
                    .eq('id', id);
                if (error) throw error;
                savedId = id;
            } else {
                const { data, error } = await _supabase
                    .from('monturas')
                    .insert([{
                        codigo: code,
                        nombre: name,
                        stock_total: stockTotal,
                        stock_disponible: stockAvail,
                        precio_venta: sellPrice
                    }])
                    .select('id')
                    .single();
                if (error) throw error;
                savedId = data?.id;
            }

            if (tableBodyMonturas) {
                if (isEditingMontura && currentEditRowMontura && savedId) {
                    const row = currentEditRowMontura;
                    row.setAttribute('data-id', savedId);
                    row.innerHTML = `
                        <td>${code}</td>
                        <td>${name}</td>
                        <td>${stockTotal}(${stockAvail})</td>
                        <td>${formatCurrency(sellPrice?.toString())}</td>
                        <td class="actions-cell">
                            <div class="actions-wrapper">
                                <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                                <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                            </div>
                        </td>
                    `;
                } else if (savedId) {
                    const newRow = document.createElement('tr');
                    newRow.setAttribute('data-id', savedId);
                    newRow.innerHTML = `
                        <td>${code}</td>
                        <td>${name}</td>
                        <td>${stockTotal}(${stockAvail})</td>
                        <td>${formatCurrency(sellPrice?.toString())}</td>
                        <td class="actions-cell">
                            <div class="actions-wrapper">
                                <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                                <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                            </div>
                        </td>
                    `;
                    tableBodyMonturas.appendChild(newRow);
                }
            }

            addFormMontura.reset();
            modalMontura.style.display = 'none';
            isEditingMontura = false;
            currentEditRowMontura = null;
        } catch (error) {
            console.error('Error saving montura:', error);
            await showCustomAlert('Error al guardar montura: ' + (error.message || JSON.stringify(error)), 'ERROR DE GUARDADO');
        }
    });
}

// Fetch Monturas
async function fetchMonturas() {
    try {
        const pageSize = 1000;
        const data = [];
        for (let from = 0; ; from += pageSize) {
            const { data: page, error } = await _supabase
                .from('monturas')
                .select('*')
                .order('codigo', { ascending: true })
                .range(from, from + pageSize - 1);

            if (error) throw error;
            if (page) data.push(...page);
            if (!page || page.length < pageSize) break;
        }

        if (tableBodyMonturas) {
            const fragment = document.createDocumentFragment();
            monturasList = data.map(m => ({
                id: m.id,
                name: m.nombre,
                price: parseFloat(m.precio_venta) || 0
            }));

            data.forEach(m => {
                const newRow = document.createElement('tr');
                newRow.setAttribute('data-id', m.id);
                newRow.innerHTML = `
                    <td>${m.codigo}</td>
                    <td>${m.nombre}</td>
                    <td>${m.stock_total}(${m.stock_disponible})</td>
                    <td>${formatCurrency(m.precio_venta?.toString())}</td>
                    <td class="actions-cell">
                        <div class="actions-wrapper">
                            <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                            <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                        </div>
                    </td>
                `;
                fragment.appendChild(newRow);
            });
            tableBodyMonturas.innerHTML = '';
            tableBodyMonturas.appendChild(fragment);
            updateDashboard();
            updateClientProductDropdowns();
        }
    } catch (error) {
        console.error('Error fetching monturas:', error);
    }
}

// Delete Logic for Monturas
if(tableBodyMonturas) {
    tableBodyMonturas.addEventListener('click', async (e) => {
        if(e.target.closest('.delete-btn')) {
            if(await showCustomConfirm('¿Estás seguro de eliminar esta montura?', { title: 'ELIMINAR MONTURA', confirmText: 'Eliminar', isDanger: true })) {
                const row = e.target.closest('tr');
                const id = row.getAttribute('data-id');
                try {
                    const { error } = await _supabase.from('monturas').delete().eq('id', id);
                    if (error) throw error;
                    row.remove();
                } catch (error) {
                    console.error('Error deleting montura:', error);
                    await showCustomAlert('Error al eliminar montura');
                }
            }
        }
        if(e.target.closest('.edit-btn')) {
            const row = e.target.closest('tr');
            const cells = row.getElementsByTagName('td');
            
            document.getElementById('m_code').value = cells[0].innerText;
            document.getElementById('m_name').value = cells[1].innerText;
            
            // Extract total and available from format "Total(Available)"
            const stockText = cells[2].innerText;
            const stockMatch = stockText.match(/(\d+)\((\d+)\)/);
            if (stockMatch) {
                document.getElementById('m_stock').value = stockMatch[1];
                document.getElementById('m_stock_available').value = stockMatch[2];
            } else {
                // Fallback for simple number
                document.getElementById('m_stock').value = stockText;
                document.getElementById('m_stock_available').value = stockText;
            }
            
            const priceText = cells[3].innerText.replace('S/. ', '').replace(',', '');
            document.getElementById('m_sell_price').value = priceText;
            
            // Set Edit Mode
            isEditingMontura = true;
            currentEditRowMontura = row;
            document.querySelector('#addMonturaModal h2').innerText = 'Editar Montura';
            modalMontura.style.display = 'block';
        }

    });
}

// Search Logic for Monturas (optimized)
const searchMonturasInput = document.getElementById('searchMonturasInput');
if (searchMonturasInput && tableBodyMonturas) {
    let monturasTimer = null;

    function filterMonturasTable(value) {
        const filter = (value || '').trim().toLowerCase();
        filterTableRowsInBatches(tableBodyMonturas, row => {
            let text = row.dataset.searchText;
            if (!text) {
                const cells = row.getElementsByTagName('td');
                const parts = [];
                for (let j = 0; j < cells.length - 1; j++) {
                    if (cells[j]) parts.push(cells[j].innerText.toLowerCase());
                }
                text = parts.join(' ');
                row.dataset.searchText = text;
            }
            return filter === '' || text.indexOf(filter) > -1;
        });
    }

    searchMonturasInput.addEventListener('input', function () {
        clearTimeout(monturasTimer);
        const val = this.value;
        monturasTimer = setTimeout(() => filterMonturasTable(val), 300);
    });

    searchMonturasInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            clearTimeout(monturasTimer);
            filterMonturasTable(this.value);
        }
    });
}


// Logic for Dashboard (Home)
function updateDashboard() {
    // 1. Update KPI Cards
    const lunasTableBody = document.querySelector('#lunasTable tbody');
    const monturasTableBody = document.querySelector('#monturasTable tbody');

    // Sum the available stock shown as Total(Available).
    function calculateTotalStock(tbody) {
        if (!tbody) return 0;
        let total = 0;
        const rows = tbody.querySelectorAll('tr');
        rows.forEach(row => {
            const cells = row.getElementsByTagName('td');
            
            // Determine Stock Index based on table (Heuristic or by ID if possible, but here we can just check length or specific tables)
            // LunasTable has 7 cells. MonturasTable now has 6 cells (Code, Name, Stock, Buy, Sell, Actions)
            // Stock is index 2 for Monturas.
            
            // However, this helper is generic. Let's make it specific or check ID.
            // Since we pass `tbody`, we can check the parent table ID if we had access, or just assume standard if we passed specific tbodies.
            
            // BETTER: modify arguments to accept stockIndex.
            
            // But to minimize code changes in this specific function let's look at how it is called.
            // It's called for monturasTableBody.
            
            // Let's refactor this function slightly or just hardcode for valid tables.
            
            if (tbody === monturasTableBody && cells.length > 2) {
                const stockText = cells[2].innerText.trim();
                const stockMatch = stockText.match(/\((\d+)\)/);
                const stockVal = stockMatch ? parseInt(stockMatch[1], 10) : parseInt(stockText, 10);
                if (!isNaN(stockVal)) {
                    total += stockVal;
                }
            }
        });
        return total;
    }

    const monturasStockTotal = calculateTotalStock(monturasTableBody);

    const kpiMonturas = document.getElementById('kpi-monturas');

    if(kpiMonturas) kpiMonturas.innerText = monturasStockTotal;


    // 2. Update Low Stock Alerts
    const alertList = document.getElementById('stockAlerts');
    
    if (alertList) {
        alertList.innerHTML = ''; // Clear existing
        let lowStockFound = false;

        // Helper to check table for low stock
        function checkTableStock(tableId, type) {
            // Skip Lunas for stock alert
            if (type === 'Luna') return;

            const rows = document.querySelectorAll(`#${tableId} tbody tr`);

            rows.forEach(row => {
                const cells = row.getElementsByTagName('td');
                
                let stockIndex = 5; // Default (Old)
                if (type === 'Montura') stockIndex = 2; // New Index for Monturas

                if(cells.length > stockIndex) {
                    const stockVal = parseInt(cells[stockIndex].innerText);
                    const code = cells[0].innerText;
                    const name = cells[1].innerText;
                    
                    if(!isNaN(stockVal) && stockVal < 5) {
                        lowStockFound = true;
                        const li = document.createElement('li');
                        li.innerHTML = `<span>${type}: ${name} (Cod: ${code})</span> <span>Stock: ${stockVal}</span>`;
                        alertList.appendChild(li);
                    }
                }
            });
        }

        checkTableStock('lunasTable', 'Luna');
        checkTableStock('monturasTable', 'Montura');

        if(!lowStockFound) {
            alertList.innerHTML = '<li class="empty-alert">Todo el stock está en niveles óptimos.</li>';
        }
    }

    // 3. Update Frame Sales Stats
    fetchMonturasSalesStats();
}

// Extract montura names from both the current and legacy purchase formats.
function getMonturaNamesFromSale(sale) {
    const parts = (sale?.datos_compra || '').split('|').map(part => part.trim());
    const monturaIndex = parts.length >= 7 ? 3 : 2;
    const monturasText = parts[monturaIndex] || '';

    if (!monturasText) return [];
    return monturasText
        .replace(/\s*\(S\/\.\s*[\d.,]+\)\s*$/i, '')
        .split(',')
        .map(name => name.trim())
        .filter(Boolean);
}

/**
 * Counts frame sales from the 'ventas' table in Supabase
 * filtered by Today and Current Week (Monday to Today).
 */
async function fetchMonturasSalesStats() {
    try {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const dayOfMonth = String(today.getDate()).padStart(2, '0');
        const dateTodayStr = `${year}-${month}-${dayOfMonth}`;

        // Calculate Monday of the current week (local)
        const monday = new Date(today);
        const dayOfWeek = today.getDay() || 7;
        if (dayOfWeek !== 1) monday.setDate(today.getDate() - (dayOfWeek - 1));
        
        const mYear = monday.getFullYear();
        const mMonth = String(monday.getMonth() + 1).padStart(2, '0');
        const mDay = String(monday.getDate()).padStart(2, '0');
        const mondayStr = `${mYear}-${mMonth}-${mDay}`;

        // 1. Fetch Today
        const { data: dataHoy, error: errorHoy } = await _supabase
            .from('ventas')
            .select('datos_compra, montura_id, montura_ids')
            .eq('fecha', dateTodayStr);
        
        if (errorHoy) throw errorHoy;

        let countHoy = 0;
        if (dataHoy) {
            dataHoy.forEach(sale => {
                countHoy += getMonturaNamesFromSale(sale).length;
            });
        }

        // 2. Fetch Weekly
        const { data: dataSemana, error: errorSemana } = await _supabase
            .from('ventas')
            .select('datos_compra, montura_id, montura_ids')
            .gte('fecha', mondayStr)
            .lte('fecha', dateTodayStr);

        if (errorSemana) throw errorSemana;

        let countSemana = 0;
        if (dataSemana) {
            dataSemana.forEach(sale => {
                countSemana += getMonturaNamesFromSale(sale).length;
            });
        }

        // Update UI
        const dashHoy = document.getElementById('dash-monturas-hoy');
        const dashSemana = document.getElementById('dash-monturas-semana');

        if (dashHoy) dashHoy.innerText = countHoy;
        if (dashSemana) dashSemana.innerText = countSemana;

    } catch (err) {
        console.error('Error fetching frame sales stats:', err);
    }
}

async function showMonturaDetailReport(period) {
    const modal = document.getElementById('monturaDetailReportModal');
    const tableBody = document.querySelector('#monturaReportTable tbody');
    const title = document.getElementById('monturaReportTitle');
    
    tableBody.innerHTML = '<tr><td colspan="2" style="text-align: center;">Cargando...</td></tr>';
    modal.style.display = 'block';

    try {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const dayOfMonth = String(today.getDate()).padStart(2, '0');
        const dateTodayStr = `${year}-${month}-${dayOfMonth}`;

        let query = _supabase.from('ventas').select('codigo_venta, datos_compra, fecha, montura_id, montura_ids');

        if (period === 'hoy') {
            title.innerText = 'Monturas Vendidas Hoy';
            query = query.eq('fecha', dateTodayStr);
        } else {
            title.innerText = 'Monturas Vendidas Esta Semana';
            const monday = new Date(today);
            const dayOfWeek = today.getDay() || 7;
            if (dayOfWeek !== 1) monday.setDate(today.getDate() - (dayOfWeek - 1));
            const mYear = monday.getFullYear();
            const mMonth = String(monday.getMonth() + 1).padStart(2, '0');
            const mDay = String(monday.getDate()).padStart(2, '0');
            const mondayStr = `${mYear}-${mMonth}-${mDay}`;
            query = query.gte('fecha', mondayStr).lte('fecha', dateTodayStr);
        }

        const { data, error } = await query;
        if (error) throw error;

        tableBody.innerHTML = '';
        if (data.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No hay monturas vendidas en este periodo.</td></tr>';
            return;
        }

        if (period === 'hoy') {
            let dailyTotal = 0;
            data.forEach(sale => {
                const monturasNames = getMonturaNamesFromSale(sale);
                
                monturasNames.forEach(mName => {
                    const qty = 1;
                    dailyTotal += qty;
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${sale.codigo_venta}</td>
                        <td>${mName}</td>
                        <td style="text-align: center;">${qty}</td>
                    `;
                    tableBody.appendChild(row);
                });
            });
            // Add total row for today
            const totalRow = document.createElement('tr');
            totalRow.className = 'montura-report-subtotal';
            totalRow.innerHTML = `
                <td colspan="2" style="text-align: right; font-weight: bold; padding: 12px 15px;">TOTAL HOY:</td>
                <td style="text-align: center; font-weight: bold; color: #2f855a;">${dailyTotal}</td>
            `;
            tableBody.appendChild(totalRow);
        } else {
            // Group Weekly by Day (Mon-Sat)
            const daysNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const grouped = {};
            
            data.forEach(sale => {
                // Parse date manually to avoid UTC shift issues
                const [y, m, d] = sale.fecha.split('-').map(Number);
                const dateObj = new Date(y, m - 1, d);
                const dayIndex = dateObj.getDay();
                if (dayIndex === 0) return; // Skip Sunday
                
                if (!grouped[dayIndex]) grouped[dayIndex] = [];
                grouped[dayIndex].push(sale);
            });

            // Display grouped (from Monday 1 to Saturday 6)
            for (let i = 1; i <= 6; i++) {
                if (grouped[i]) {
                    const headerRow = document.createElement('tr');
                    headerRow.className = 'montura-report-day';
                    headerRow.innerHTML = `<td colspan="3" class="day-header">${daysNames[i]}</td>`;
                    tableBody.appendChild(headerRow);
                    
                    let dayTotal = 0;
                    grouped[i].forEach(sale => {
                        const monturasNames = getMonturaNamesFromSale(sale);
                        
                        monturasNames.forEach(mName => {
                            const qty = 1;
                            dayTotal += qty;
                            const row = document.createElement('tr');
                            row.innerHTML = `
                                <td style="padding-left: 20px;">${sale.codigo_venta}</td>
                                <td>${mName}</td>
                                <td style="text-align: center;">${qty}</td>
                            `;
                            tableBody.appendChild(row);
                        });
                    });

                    // Add total row for the day
                    const totalRow = document.createElement('tr');
                    totalRow.className = 'montura-report-subtotal';
                    totalRow.innerHTML = `
                        <td colspan="2" style="text-align: right; font-weight: bold; padding: 10px 15px; font-size: 13px;">SUBTOTAL ${daysNames[i].toUpperCase()}:</td>
                        <td style="text-align: center; font-weight: bold; color: #2d3748;">${dayTotal}</td>
                    `;
                    tableBody.appendChild(totalRow);
                }
            }
        }

        // Setup PDF export listener for this specific data
        const btnExport = document.getElementById('btnExportMonturaPDF');
        if (btnExport) {
            btnExport.onclick = () => exportMonturaReportPDF(period, data);
        }

    } catch (err) {
        console.error('Error fetching detail report:', err);
        tableBody.innerHTML = '<tr><td colspan="2" style="text-align: center; color: red;">Error al cargar datos</td></tr>';
    }
}

function exportMonturaReportPDF(period, data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const titleText = period === 'hoy' ? 'REPORTE DE MONTURAS VENDIDAS - HOY' : 'REPORTE DE MONTURAS VENDIDAS - SEMANAL';
    
    doc.setFontSize(18);
    doc.setTextColor(40);
    doc.text(titleText, 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Fecha de generación: ${new Date().toLocaleString()}`, 14, 30);

    const tableData = [];
    if (period === 'hoy') {
        let totalHoy = 0;
        data.forEach(sale => {
            const monturasNames = getMonturaNamesFromSale(sale);
            monturasNames.forEach(mName => {
                const qty = 1;
                totalHoy += qty;
                tableData.push([sale.codigo_venta, mName, qty]);
            });
        });
        tableData.push([
            { content: 'TOTAL HOY:', colSpan: 2, styles: { halign: 'right', fontStyle: 'bold', fillColor: [240, 255, 244] } },
            { content: totalHoy.toString(), styles: { halign: 'center', fontStyle: 'bold', textColor: [47, 133, 90], fillColor: [240, 255, 244] } }
        ]);
    } else {
        const daysNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
        const grouped = {};
        data.forEach(sale => {
            const [y, m, d] = sale.fecha.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            const dayIndex = dateObj.getDay();
            if (dayIndex === 0) return;
            if (!grouped[dayIndex]) grouped[dayIndex] = [];
            grouped[dayIndex].push(sale);
        });

        for (let i = 1; i <= 6; i++) {
            if (grouped[i]) {
                tableData.push([ { content: daysNames[i], colSpan: 3, styles: { fillColor: [56, 161, 105], textColor: [255, 255, 255], fontStyle: 'bold' } } ]);
                let daySum = 0;
                grouped[i].forEach(sale => {
                    const monturasNames = getMonturaNamesFromSale(sale);
                    monturasNames.forEach(mName => {
                        const qty = 1;
                        daySum += qty;
                        tableData.push([sale.codigo_venta, mName, qty]);
                    });
                });
                tableData.push([
                    { content: `SUBTOTAL ${daysNames[i].toUpperCase()}:`, colSpan: 2, styles: { halign: 'right', fontStyle: 'bold', fillColor: [245, 245, 245] } },
                    { content: daySum.toString(), styles: { halign: 'center', fontStyle: 'bold', fillColor: [245, 245, 245] } }
                ]);
            }
        }
    }

    doc.autoTable({
        startY: 35,
        head: [['ID VENTA', 'NOMBRE DE MONTURA', 'CANT.']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [56, 161, 105] },
        styles: { fontSize: 10 }
    });

    const fileName = `Reporte_Monturas_${period}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
}

// Event Listeners for Frame Sales Breakdown
document.getElementById('dash-monturas-hoy-link')?.addEventListener('click', () => showMonturaDetailReport('hoy'));
document.getElementById('dash-monturas-semana-link')?.addEventListener('click', () => showMonturaDetailReport('semana'));

// Close Report Modal logic
const modalReport = document.getElementById('monturaDetailReportModal');
const closeReportBtn = document.querySelector('.report-modal-close');
if(closeReportBtn) {
    closeReportBtn.onclick = () => modalReport.style.display = 'none';
}
window.addEventListener('click', (event) => {
    if (event.target == modalReport) {
        modalReport.style.display = "none";
    }
});

// Using MutationObserver to automatically update dashboard when tables change
const configObserver = { childList: true, subtree: true };
const callbackObserver = function(mutationsList, observer) {
    for(const mutation of mutationsList) {
        if (mutation.type === 'childList') {
            updateDashboard();
        }
    }
};
const dashboardObserver = new MutationObserver(callbackObserver);
const lunasTbody = document.querySelector('#lunasTable tbody');
const monturasTbody = document.querySelector('#monturasTable tbody');

if(lunasTbody) dashboardObserver.observe(lunasTbody, configObserver);
if(monturasTbody) dashboardObserver.observe(monturasTbody, configObserver);

// Login Logic
const loginContainer = document.getElementById('loginContainer');
const mainApp = document.getElementById('mainApp');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');
let appDataLoadedForSession = false;

function loadInitialAppData() {
    if (appDataLoadedForSession) return;
    appDataLoadedForSession = true;

    Promise.all([
        fetchLunas(),
        fetchMonturas(),
        fetchClients(),
        fetchExpenses(),
        fetchVendedoras(),
        fetchLatestSales(5)
    ]).then(() => updateFinancialDashboards());
}

// Check Session on Load
async function checkSession() {
    try {
        const { data: { session }, error } = await _supabase.auth.getSession();
        if (error) throw error;
        
        if (session) {
            console.log('Session found, showing app');
            showApp();
        } else {
            console.log('No session found, showing login');
            showLogin();
        }
    } catch (err) {
        console.warn('Session check warning (normal on some browsers):', err);
        showLogin();
    }
}

// Listen for Auth changes (Login/Logout)
_supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN') {
        showApp();
    } else if (event === 'SIGNED_OUT') {
        showLogin();
    }
});

function showApp() {
    if(loginContainer) loginContainer.style.display = 'none';
    if(mainApp) {
        mainApp.style.display = 'block';
        updateDashboard(); // Refresh dashboard on show
        loadInitialAppData();
    }
}

function showLogin() {
    appDataLoadedForSession = false;
    if(mainApp) mainApp.style.display = 'none';
    if(loginContainer) loginContainer.style.display = 'flex';
}

if(loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userInput = document.getElementById('username').value;
        const pass = document.getElementById('password').value;

        // Map short username to internal email format for Supabase
        const email = userInput.includes('@') ? userInput : `${userInput}@optica.com`;

        try {
            const { data, error } = await _supabase.auth.signInWithPassword({
                email: email,
                password: pass,
            });

            if (error) {
                loginError.innerText = 'Correo o contraseña incorrectos';
                // Animation shake
                const box = document.querySelector('.login-box');
                box.style.animation = 'shake 0.5s';
                setTimeout(() => box.style.animation = 'none', 500);
            } else {
                loginError.innerText = '';
                // The onAuthStateChange listener will handle showing the app
            }
        } catch (err) {
            console.error('Error during login:', err);
            loginError.innerText = 'Error al conectar con el servidor';
        }
    });

    // Add shake animation style dynamically
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes shake {
            0% { transform: translateX(0); }
            25% { transform: translateX(-10px); }
            50% { transform: translateX(10px); }
            75% { transform: translateX(-10px); }
            100% { transform: translateX(0); }
        }
    `;
    document.head.appendChild(style);
}

if(logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        if(await showCustomConfirm('¿Cerrar sesión?', { title: 'CERRAR SESIÓN', confirmText: 'Salir', cancelText: 'Permanecer' })) {
            const { error } = await _supabase.auth.signOut();
            if (error) {
                console.error('Error signing out:', error);
            } else {
                showLogin();
                if(loginForm) loginForm.reset();
            }
        }
    });
}

// ==========================================
// EXPORT LUNAS & MONTURAS PDF LOGIC
// ==========================================

function setupExportLunas() {
    const btnOpen = document.getElementById('btnOpenExportLunas');
    const modal = document.getElementById('exportLunasModal');
    const closeBtn = document.querySelector('.export-lunas-close');
    const btnGenerate = document.getElementById('btnGenerateLunasPDF');

    if (btnOpen && modal) {
        btnOpen.addEventListener('click', () => {
            document.getElementById('exportLunasStartDate').value = getLocalDateString();
            document.getElementById('exportLunasEndDate').value = getLocalDateString();
            modal.style.display = 'block';
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    if (btnGenerate) {
        btnGenerate.addEventListener('click', () => {
            const start = document.getElementById('exportLunasStartDate').value;
            const end = document.getElementById('exportLunasEndDate').value;
            generateLunasPDF(start, end);
            modal.style.display = 'none';
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target == modal) modal.style.display = 'none';
    });
}

async function generateLunasPDF(startDate, endDate) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('l'); // Landscape for more columns

    doc.setFontSize(18);
    doc.text('Reporte de Lunas - OPTICA ROMA', 14, 20);
    doc.setFontSize(11);
    doc.text(`Rango: ${startDate} al ${endDate}`, 14, 30);
    doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 37);

    const rows = [];
    const tableRows = document.querySelectorAll('#lunasTable tbody tr');

    tableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 7) {
            const date = cells[6].innerText;
            if (date >= startDate && date <= endDate) {
                rows.push([
                    cells[0].innerText, // Code
                    cells[1].innerText, // Name
                    cells[2].innerText, // Lab
                    cells[3].innerText, // Measure
                    cells[4].innerText, // Buy Price
                    cells[5].innerText, // Sell Price
                    date               // Date
                ]);
            }
        }
    });

    if (rows.length > 0) {
        doc.autoTable({
            startY: 45,
            head: [['Código', 'Nombre', 'Laboratorio', 'Medida', 'P. Compra', 'P. Venta', 'Fecha']],
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [0, 153, 0] }
        });
        doc.save(`Reporte_Lunas_${startDate}_${endDate}.pdf`);
    } else {
        await showCustomAlert('No se encontraron lunas en el rango de fechas seleccionado.', 'REPORTE VACÍO');
    }
}

function setupExportMonturas() {
    const btnOpen = document.getElementById('btnOpenExportMonturas');
    const modal = document.getElementById('exportMonturasModal');
    const closeBtn = document.querySelector('.export-monturas-close');
    const btnGenerate = document.getElementById('btnGenerateMonturasPDF');

    if (btnOpen && modal) {
        btnOpen.addEventListener('click', () => {
            document.getElementById('exportMonturasStartDate').value = getLocalDateString();
            document.getElementById('exportMonturasEndDate').value = getLocalDateString();
            modal.style.display = 'block';
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    if (btnGenerate) {
        btnGenerate.addEventListener('click', () => {
            const start = document.getElementById('exportMonturasStartDate').value;
            const end = document.getElementById('exportMonturasEndDate').value;
            generateMonturasPDF(start, end);
            modal.style.display = 'none';
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target == modal) modal.style.display = 'none';
    });
}

async function generateMonturasPDF(startDate, endDate) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text('Reporte de Monturas - OPTICA ROMA', 14, 20);
    doc.setFontSize(11);
    doc.text(`Rango: ${startDate} al ${endDate}`, 14, 30);
    doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 37);

    const rows = [];
    const tableRows = document.querySelectorAll('#monturasTable tbody tr');

    tableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 5) {
            const date = cells[4].innerText;
            if (date >= startDate && date <= endDate) {
                rows.push([
                    cells[0].innerText, // Code
                    cells[1].innerText, // Name
                    cells[2].innerText, // Stock
                    cells[3].innerText, // Sell Price
                    date               // Date
                ]);
            }
        }
    });

    if (rows.length > 0) {
        doc.autoTable({
            startY: 45,
            head: [['Código', 'Nombre', 'Stock', 'Precio Venta', 'Fecha']],
            body: rows,
            theme: 'grid',
            headStyles: { fillColor: [0, 153, 0] }
        });
        doc.save(`Reporte_Monturas_${startDate}_${endDate}.pdf`);
    } else {
        await showCustomAlert('No se encontraron monturas en el rango de fechas seleccionado.', 'REPORTE VACÍO');
    }
}



// HELPER: Auto-select numeric inputs on focus for better UX
function setupAutoSelectOnFocus() {
    const fields = [
        'buyPrice', 'sellPrice', 
        'm_sellPrice', 'm_stock',
        'c_total', 'c_advance',
        'e_amount', 'split_amount_1', 'split_amount_2'
    ];
    
    fields.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('focus', function() {
                // Use a slight timeout to ensure selection works on some browsers
                setTimeout(() => this.select(), 10);
            });
        }
    });
}

// User Management Logic
const btnAddUser = document.getElementById('btnAddUser');
if(btnAddUser) {
    btnAddUser.addEventListener('click', async () => {
        await showCustomAlert('Funcionalidad de "Crear Nuevo Usuario" disponible en la versión completa con Base de Datos.', 'PROXIMAMENTE');
    });
}

// ==========================================
// HELPER: Decrement Montura Stock
// ==========================================

async function decrementMonturaStock(monturaName, transactionDate) {
    if (!monturaName) return true; // No montura selected, proceed normally
    
    const monturasRows = document.querySelectorAll('#monturasTable tbody tr');
    
    for (let row of monturasRows) {
        const cells = row.getElementsByTagName('td');
        if (cells.length > 2) {
            const name = cells[1].innerText; // Column 1 is Name
            
            if (name === monturaName) {
                const stockCell = cells[2]; // Column 2 is Stock
                const stockText = stockCell.innerText;
                
                // Parse format "Total(Available)"
                const match = stockText.match(/(\d+)\((\d+)\)/);
                
                if (match) {
                    const total = parseInt(match[1]);
                    let available = parseInt(match[2]);
                    
                    if (available <= 0) {
                        await showCustomAlert(`No hay stock disponible para la montura "${monturaName}".`, 'STOCK AGOTADO');
                        return false;
                    }
                    
                    // Decrement available
                    available--;
                    stockCell.innerText = `${total}(${available})`;
                    return true;
                } else {
                    // Fallback for old format
                    const currentStock = parseInt(stockText);
                    if (isNaN(currentStock) || currentStock <= 0) {
                        await showCustomAlert(`No hay stock disponible.`, 'STOCK AGOTADO');
                        return false;
                    }
                    stockCell.innerText = `${currentStock}(${currentStock - 1})`;
                    return true;
                }
            }
        }
    }
    
    // Montura not found in table
    await showCustomAlert(`No se encontró la montura "${monturaName}" en el inventario.`, 'MONTAJE NO ENCONTRADO');
    return false;
}

// ==========================================
// HELPER: Increment Montura Stock
// ==========================================

function incrementMonturaStock(monturaName) {
    if (!monturaName) return; // No montura to increment
    
    const monturasRows = document.querySelectorAll('#monturasTable tbody tr');
    
    for (let row of monturasRows) {
        const cells = row.getElementsByTagName('td');
        if (cells.length > 2) {
            const name = cells[1].innerText; // Column 1 is Name
            
            if (name === monturaName) {
                const stockCell = cells[2]; // Column 2 is Stock
                const stockText = stockCell.innerText;
                const match = stockText.match(/(\d+)\((\d+)\)/);
                
                if (match) {
                    const total = match[1];
                    let available = parseInt(match[2]);
                    available++;
                    stockCell.innerText = `${total}(${available})`;
                } else {
                    // Fallback
                    const currentStock = parseInt(stockText);
                    if (!isNaN(currentStock)) {
                        stockCell.innerText = `${currentStock}(${currentStock + 1})`;
                    }
                }
                
                return;
            }
        }
    }
}

// ==========================================
// CLIENTS LOGIC
// ==========================================

const modalClient = document.getElementById('addClientModal');
const btnAddClient = document.getElementById('btnAddClient');
const closeBtnClient = document.querySelector('.client-close');
const addFormClient = document.getElementById('addClientForm');
const tableBodyClients = document.querySelector('#clientsTable tbody');
let isEditingClient = false;
let currentEditRowClient = null;
let originalMonturaId = null; // Track original montura ID when editing
let originalMonturaIds = null; // Track multiple original IDs
let originalMonturaName = null; // Track original montura name when editing
let initialAdvanceOnEdit = 0; // TRACK INITIAL ADVANCE
let initialTotalOnEdit = 0; // TRACK INITIAL TOTAL
let originalConsultaName = null; // TRACK ORIGINAL DOCTOR FOR CLEANUP
let originalSaleDate = null; // TRACK ORIGINAL DATE FOR CLEANUP
let originalSaleCreatedAt = null; // DISTINGUISH THE INITIAL PAYMENT FROM LATER PAYMENTS
let originalEgresoId = null; // TRACK ORIGINAL EGRESO LINK
let originalLunaId = null; // TRACK GENERATED LENS LINK FOR CLEANUP ON EDIT
let originalGarantiaEgresoId = null; // TRACK THE EXPENSE CREATED FOR A WARRANTY NOTE
let selectedMonturas = []; // Array of {id, name} for current form

// ===== Garantía: a normal sale note marked as warranty, with optional details =====
function setWarrantyFields(sale = null) {
    const chk = document.getElementById('chk_garantia');
    const isWarranty = !!sale?.es_garantia;
    if (chk) chk.checked = isWarranty;
    applyWarrantyMode(isWarranty);
    const values = {
        g_nota_origen: sale?.garantia_nota_origen || '',
        g_laboratorio: sale?.garantia_laboratorio || '',
        g_motivo: sale?.garantia_motivo || '',
        g_costo: sale?.garantia_costo ?? ''
    };
    Object.entries(values).forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input) input.value = value;
    });
}

function readWarrantyForm() {
    const chk = document.getElementById('chk_garantia');
    const text = id => (document.getElementById(id)?.value || '').trim();
    const isWarranty = !!chk?.checked;
    const costRaw = text('g_costo');
    const cost = costRaw === '' ? null : Number(costRaw);
    return {
        isWarranty,
        costRaw,
        cost,
        notaOrigen: isWarranty ? (text('g_nota_origen') || null) : null,
        laboratorio: isWarranty ? (text('g_laboratorio') || null) : null,
        motivo: isWarranty ? (text('g_motivo') || null) : null
    };
}

function getWarrantyBadge(sale) {
    return sale?.es_garantia ? '<span class="warranty-badge" title="Garantía">G</span>' : '';
}

function getWarrantyDetail(sale) {
    if (!sale?.es_garantia) return '';
    const parts = [];
    if (sale.garantia_nota_origen) parts.push(`de nota ${escapeWarrantyText(sale.garantia_nota_origen)}`);
    if (sale.garantia_laboratorio) parts.push(escapeWarrantyText(sale.garantia_laboratorio));
    if (sale.garantia_motivo) parts.push(escapeWarrantyText(sale.garantia_motivo));
    if (sale.garantia_costo != null) parts.push(`costo ${formatCurrency(String(sale.garantia_costo))}`);
    return `<span class="warranty-detail"><strong>Garantía</strong>${parts.length ? ': ' + parts.join(' · ') : ''}</span>`;
}

function getWarrantySearchText(sale) {
    if (!sale?.es_garantia) return '';
    return ['garantia', 'garantía', sale.garantia_nota_origen, sale.garantia_laboratorio, sale.garantia_motivo]
        .filter(Boolean).join(' ');
}

function escapeWarrantyText(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// Warranty mode: section 02 becomes "Detalle de la garantía". Products, lens, prescription,
// frame and consultation are hidden and ignored on save (no stock, lens or consultation records).
function applyWarrantyMode(isWarranty) {
    const show = (id, visible) => {
        const el = document.getElementById(id);
        if (el) el.style.display = visible ? '' : 'none';
    };
    show('garantia_fields', isWarranty);
    show('sale_products_heading', !isWarranty);
    show('sale_summary_group', !isWarranty);

    const productsGroup = document.getElementById('sale_products_group');
    if (productsGroup) {
        Array.from(productsGroup.children).forEach(child => {
            if (child.id !== 'sale_vendedora_field') child.style.display = isWarranty ? 'none' : '';
        });
    }

    // Section 03 (client payment) does not apply: a warranty is saved with total 0 and no payment.
    const paymentHeading = document.querySelector('#addClientForm .sale-form-heading-payment');
    for (let el = paymentHeading; el && !el.matches('button[type="submit"]'); el = el.nextElementSibling) {
        el.classList.toggle('warranty-hidden', isWarranty);
    }

    const vendedora = document.getElementById('sel_vendedora');
    if (vendedora) vendedora.required = !isWarranty;

    // A warranty usually has no payment; the save logic still asks for a method if an advance is entered.
    const paymentMethod = document.getElementById('c_payment_method');
    if (paymentMethod) {
        if (isWarranty) {
            if (paymentMethod.dataset.requiredBeforeWarranty === undefined) {
                paymentMethod.dataset.requiredBeforeWarranty = paymentMethod.required ? '1' : '0';
            }
            paymentMethod.required = false;
        } else if (paymentMethod.dataset.requiredBeforeWarranty !== undefined) {
            const splitChecked = document.getElementById('chk_split_payment')?.checked;
            paymentMethod.required = paymentMethod.dataset.requiredBeforeWarranty === '1' && !splitChecked;
            delete paymentMethod.dataset.requiredBeforeWarranty;
        }
    }
    ['c_total', 'c_advance'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.required = !isWarranty;
    });
    const vendedoraLabel = document.getElementById('sel_vendedora_label');
    if (vendedoraLabel) {
        vendedoraLabel.innerHTML = isWarranty
            ? 'Atendido por <span class="optional-label">(opcional)</span>'
            : 'Vendedora';
    }
}

function buildWarrantyPurchaseData() {
    // Keep the 7-part format so lists and reports still read the seller (last part).
    const vendedora = document.getElementById('sel_vendedora')?.value || '';
    return `||||||${vendedora}`;
}

const chkGarantia = document.getElementById('chk_garantia');
if (chkGarantia) {
    chkGarantia.addEventListener('change', () => {
        applyWarrantyMode(chkGarantia.checked);
        const total = document.getElementById('c_total');
        const advance = document.getElementById('c_advance');
        if (chkGarantia.checked) {
            // A warranty is usually free for the client; it can still be changed by hand.
            if (total) total.value = '0';
            if (advance) advance.value = '0';
        } else if (typeof calculateSaleTotalFromProducts === 'function') {
            calculateSaleTotalFromProducts();
        }
        if (typeof calculateBalance === 'function') calculateBalance();
    });
}
let selectedLaboratorios = []; // Array of strings for current form
let isSavingClientSale = false;
const prescriptionFieldIds = [
    'rx_od_sphere', 'rx_od_cylinder', 'rx_od_axis',
    'rx_oi_sphere', 'rx_oi_cylinder', 'rx_oi_axis',
    'rx_addition', 'rx_observations'
];
let generatedPrescriptionMeasure = '';

function resetPrescriptionFields() {
    prescriptionFieldIds.forEach(id => {
        const input = getEl(id);
        if (input) input.value = '';
    });
    generatedPrescriptionMeasure = '';
}

function restorePrescriptionFields(measure) {
    resetPrescriptionFields();
    const pattern = /^OD: Esfera ([^,]*), Cilindro ([^,]*), Eje ([^;]*); OI: Esfera ([^,]*), Cilindro ([^,]*), Eje ([^;]*); Adición: ([^;]*); Observaciones: (.*)$/;
    const match = String(measure || '').match(pattern);
    if (!match) return;

    const values = {
        rx_od_sphere: match[1], rx_od_cylinder: match[2], rx_od_axis: match[3].replace(/°$/, ''),
        rx_oi_sphere: match[4], rx_oi_cylinder: match[5], rx_oi_axis: match[6].replace(/°$/, ''),
        rx_addition: match[7], rx_observations: match[8]
    };
    Object.entries(values).forEach(([id, value]) => {
        const input = getEl(id);
        if (input) input.value = value === '—' ? '' : value;
    });
    generatedPrescriptionMeasure = measure;
}

function syncPrescriptionMeasure() {
    const value = id => (getEl(id)?.value || '').trim().replace(/[|~]/g, '/');
    const ids = prescriptionFieldIds;
    const hasAnyValue = ids.some(id => value(id));
    const measureInput = getEl('c_luna_measure');
    if (!measureInput) return;

    if (hasAnyValue) {
        const priorMeasure = measureInput.value.trim();
        if (priorMeasure && priorMeasure !== generatedPrescriptionMeasure && !priorMeasure.startsWith('OD: Esfera ')) {
            const observationsInput = getEl('rx_observations');
            if (observationsInput && !observationsInput.value.includes('Medida previa:')) {
                const observation = observationsInput.value.trim();
                observationsInput.value = `${observation ? `${observation} · ` : ''}Medida previa: ${priorMeasure}`.replace(/[|~]/g, '/');
            }
        }
        const axis = id => value(id) ? `${value(id)}°` : '—';
        const measure = `OD: Esfera ${value('rx_od_sphere') || '—'}, Cilindro ${value('rx_od_cylinder') || '—'}, Eje ${axis('rx_od_axis')}; OI: Esfera ${value('rx_oi_sphere') || '—'}, Cilindro ${value('rx_oi_cylinder') || '—'}, Eje ${axis('rx_oi_axis')}; Adición: ${value('rx_addition') || '—'}; Observaciones: ${value('rx_observations') || '—'}`;
        measureInput.value = measure;
        generatedPrescriptionMeasure = measure;
    } else if (generatedPrescriptionMeasure && measureInput.value === generatedPrescriptionMeasure) {
        measureInput.value = '';
        generatedPrescriptionMeasure = '';
    }

    updatePurchaseDataString();
}


// Helper: Calculate Balance
function calculateBalance() {
    const total = parseFloat(document.getElementById('c_total').value) || 0;
    const advance = parseFloat(document.getElementById('c_advance').value) || 0;
    const balance = total - advance;
    document.getElementById('c_balance').value = formatCurrency(balance.toString());
}

function calculateSaleTotalFromProducts() {
    const totalInput = getEl('c_total');
    const priceInputs = [getEl('c_luna_price'), getEl('c_montura_price')].filter(Boolean);
    if (!totalInput || priceInputs.length === 0) return;

    const subtotal = priceInputs.reduce((sum, input) => {
        const amount = Number(input.value);
        return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
    }, 0);
    totalInput.value = subtotal.toFixed(2);
    calculateBalance();
}

function extractPriceFromPurchaseText(value) {
    const text = String(value || '').trim();
    const match = text.match(/\(S\/\.\s*([\d,]+(?:\.\d{1,2})?)\)\s*$/i);
    if (!match) return { name: text, price: '' };
    return {
        name: text.slice(0, match.index).trim(),
        price: Number(match[1].replace(/,/g, '')).toFixed(2)
    };
}

// Event Listeners for Balance Calc
if(document.getElementById('c_total') && document.getElementById('c_advance')) {
    document.getElementById('c_total').addEventListener('input', calculateBalance);
    document.getElementById('c_advance').addEventListener('input', calculateBalance);
}


// Open Modal Client
const bAddCl = getEl('btnAddClient');
if(bAddCl) {
    bAddCl.addEventListener('click', () => {
        const afCl = getEl('addClientForm');
        if (afCl) afCl.reset();
        resetPrescriptionFields();
        
        // RESET TRACKING VARIABLES FOR NEW SALE
        isEditingClient = false;
        currentEditRowClient = null;
        originalConsultaName = null;
        originalSaleDate = null;
        originalSaleCreatedAt = null;
        originalEgresoId = null;
        originalLunaId = null;
        originalGarantiaEgresoId = null;
        setWarrantyFields(null);
        initialAdvanceOnEdit = 0;
        selectedMonturas = [];
        selectedLaboratorios = [];
        renderLaboratorioTags();
        
        const h2 = document.querySelector('#addClientModal h2');
        if (h2) h2.innerText = 'Registrar nueva venta';
        
        const cidInput = getEl('c_id');
        const cdateInput = getEl('c_date');
        const cbalInput = getEl('c_balance');
        
        if (cidInput) cidInput.value = '';
        if (cdateInput) cdateInput.value = getLocalDateString();
        if (cbalInput) cbalInput.value = 'S/. 0.00';
        
        // Reset and Populate Dropdowns
        updateClientProductDropdowns();

        // Reset split payment UI
        const chkSP = getEl('chk_split_payment');
        const spCont = getEl('split_payment_container');
        const snCont = getEl('single_payment_container');
        if (chkSP) chkSP.checked = false;
        if (spCont) spCont.style.display = 'none';
        if (snCont) snCont.style.display = 'block';
        const cPM = getEl('c_payment_method');
        if (cPM) cPM.required = true;
        
        const mCl = getEl('addClientModal');
        if (mCl) mCl.style.display = 'block';
    });
}

// ==========================================
// DYNAMIC PRODUCT SELECTION LOGIC
// ==========================================

// Helper for robust element acquisition
function getEl(id) {
    return document.getElementById(id);
}


// Fetch and populate vendedoras from Supabase
async function fetchVendedoras() {
    const el = document.getElementById('sel_vendedora');
    const container = document.getElementById('vendedorasListContainer');
    
    if (!el) return;

    try {
        const { data, error } = await _supabase
            .from('vendedoras')
            .select('*')
            .order('nombre', { ascending: true });
        
        if (error) throw error;

        el.innerHTML = '<option value="">Vendedora</option>';
        
        if (container) container.innerHTML = '';

        if (!data || data.length === 0) return;

        data.forEach(v => {
            const opt = document.createElement('option');
            opt.value = v.nombre;
            opt.text = v.nombre;
            el.appendChild(opt);

            if (container) {
                const item = document.createElement('div');
                item.className = 'vendedora-item';
                item.innerHTML = `
                    <span>${v.nombre}</span>
                    <button class="btn-delete-v" onclick="deleteVendedora('${v.nombre}')">
                        <i class='bx bx-trash'></i>
                    </button>
                `;
                container.appendChild(item);
            }
        });
    } catch (err) {
        console.error('Error in fetchVendedoras:', err);
    }
}

function syncLaboratoriosSelect() {
    const el = document.getElementById('sel_laboratorio');
    const container = document.getElementById('laboratoriosListContainer');
    if (!el) return;

    const saved = localStorage.getItem('optica_laboratories');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                laboratories = parsed;
            } else {
                laboratories = [];
            }
        } catch (error) {
            console.error('Error parsing stored laboratories:', error);
            laboratories = [];
        }
    } else {
        laboratories = [];
    }

    const currentValue = selectedLaboratorios.length > 0 ? selectedLaboratorios[selectedLaboratorios.length - 1] : '';

    el.innerHTML = '<option value="">Laboratorio</option>';
    if (container) container.innerHTML = '';

    laboratories.forEach(lab => {
        const opt = document.createElement('option');
        opt.value = lab;
        opt.text = lab;
        el.appendChild(opt);

        if (container) {
            const item = document.createElement('div');
            item.className = 'vendedora-item';
            item.innerHTML = `
                <span>${lab}</span>
                <button class="btn-delete-v" onclick="deleteLaboratorio('${lab}')">
                    <i class='bx bx-trash'></i>
                </button>
            `;
            container.appendChild(item);
        }
    });

    if (currentValue && laboratories.includes(currentValue)) {
        el.value = currentValue;
    } else {
        el.value = '';
    }
}

function saveLaboratories() {
    localStorage.setItem('optica_laboratories', JSON.stringify(laboratories));
}

async function deleteLaboratorio(name) {
    const confirmed = await showCustomConfirm(`¿Seguro que deseas eliminar "${name}"?`, {
        title: 'ELIMINAR LABORATORIO',
        confirmText: 'Eliminar',
        isDanger: true
    });

    if (!confirmed) return;

    laboratories = laboratories.filter(lab => lab !== name);
    saveLaboratories();
    syncLaboratoriosSelect();

    const current = document.getElementById('sel_laboratorio');
    if (current && current.value === name) {
        current.value = '';
    }
    updatePurchaseDataString();
}

const bAddLab = document.getElementById('btnAddLaboratorio');
if (bAddLab) {
    bAddLab.addEventListener('click', () => {
        const modalLab = document.getElementById('addLaboratorioModal');
        if (modalLab) {
            modalLab.style.display = 'block';
            syncLaboratoriosSelect();
        }
    });
}

const cBtnLab = document.querySelector('.laboratorio-close');
if (cBtnLab) {
    cBtnLab.addEventListener('click', () => {
        const modalLab = document.getElementById('addLaboratorioModal');
        if (modalLab) modalLab.style.display = 'none';
    });
}

const afLaboratorio = document.getElementById('addLaboratorioForm');
if (afLaboratorio) {
    afLaboratorio.addEventListener('submit', async (e) => {
        e.preventDefault();
        const labInput = document.getElementById('lab_name');
        const labName = labInput ? labInput.value.trim() : '';
        if (!labName) return;

        const normalized = labName.toUpperCase();
        if (!laboratories.includes(normalized)) {
            laboratories.push(normalized);
            saveLaboratories();
        }

        syncLaboratoriosSelect();

        const selLab = document.getElementById('sel_laboratorio');
    if (selLab) {
        selLab.value = normalized;
        addSelectedLaboratorio(normalized);
    }
        updatePurchaseDataString();

        const modalLab = document.getElementById('addLaboratorioModal');
        if (modalLab) modalLab.style.display = 'none';
        afLaboratorio.reset();
        await showCustomAlert(`Laboratorio ${normalized} agregado correctamente`, 'EXITO');
    });
}

// Delete vendedora logic
async function deleteVendedora(name) {
    const confirm = await showCustomConfirm(`¿Estás seguro de que deseas eliminar a "${name}"? Esta acción no se puede deshacer.`, {
        title: 'ELIMINAR VENDEDORA',
        confirmText: 'Eliminar',
        isDanger: true
    });

    if (confirm) {
        try {
            const { error } = await _supabase
                .from('vendedoras')
                .delete()
                .eq('nombre', name);
            
            if (error) throw error;

            await fetchVendedoras();
            await showCustomAlert(`Vendedora "${name}" eliminada.`, 'EXITO');
        } catch (err) {
            console.error('Error deleting vendedora:', err);
            await showCustomAlert('No se pudo eliminar la vendedora. Es posible que tenga ventas asociadas.', 'ERROR');
        }
    }
}

// Open stylized modal for new seller
const bAddVend = getEl('btnAddVendedora');
if (bAddVend) {
    bAddVend.addEventListener('click', () => {
        const mVend = getEl('addVendedoraModal');
        if (mVend) {
            mVend.style.display = 'block';
            fetchVendedoras(); // Refresh list when opening
        }
    });
}

// Close seller modal
const cBtnVend = document.querySelector('.vendedora-close');
if (cBtnVend) {
    cBtnVend.addEventListener('click', () => {
        const mVend = getEl('addVendedoraModal');
        if (mVend) mVend.style.display = 'none';
    });
}

// Submit new seller to Supabase and update dropdown
const afVendedora = getEl('addVendedoraForm');
if (afVendedora) {
    afVendedora.addEventListener('submit', async (e) => {
        e.preventDefault();
        const vInput = getEl('v_name');
        const vName = vInput ? vInput.value.trim() : '';
        if (!vName) return;

        try {
            const { error } = await _supabase
                .from('vendedoras')
                .insert([{ nombre: vName }]);
            
            if (error) throw error;

            await fetchVendedoras();
            
            const sVendedora = getEl('sel_vendedora');
            if (sVendedora) sVendedora.value = vName;
            
            updatePurchaseDataString();
            const mVendedora = getEl('addVendedoraModal');
            if (mVendedora) mVendedora.style.display = 'none';
            afVendedora.reset();
            await showCustomAlert(`Vendedora ${vName} agregada correctamente`, 'EXITO');
        } catch (err) {
            console.error('Error adding vendedora:', err);
            await showCustomAlert('Error al guardar la vendedora', 'ERROR');
        }
    });
}

let lunasData = {}; // Structure: { "LunaName": ["Measure1", "Measure2"] }
let monturasList = []; // Structure: [{ id, name, price }]

function parseCurrencyValue(value) {
    if (!value) return 0;
    const numberVal = parseFloat(value.replace(/[^0-9.-]+/g, ''));
    return isNaN(numberVal) ? 0 : numberVal;
}

function updateClientProductDropdowns() {
    fetchVendedoras();
    syncLaboratoriosSelect();

    const compareMonturaNames = (first, second) =>
        first.name.localeCompare(second.name, 'es', { sensitivity: 'base' });

    if (monturasList.length === 0) {
        const tableMont = getEl('monturasTable');
        if (tableMont) {
            const monturasRows = tableMont.querySelectorAll('tbody tr');
            monturasRows.forEach(row => {
                const id = row.getAttribute('data-id');
                const cells = row.getElementsByTagName('td');
                if (cells.length > 3) {
                    const name = cells[1].innerText;
                    const priceText = cells[3].innerText;
                    const price = parseCurrencyValue(priceText);
                    if (!monturasList.some(m => m.id === id)) {
                        monturasList.push({ id, name, price });
                    }
                }
            });
        }
    }

    // 3. Reset Luna Inputs
    const cLunaName = getEl('c_luna_name');
    const cLunaMeasure = getEl('c_luna_measure');
    if(cLunaName) cLunaName.value = '';
    if(cLunaMeasure) cLunaMeasure.value = '';
    resetPrescriptionFields();

    // 4. Reset Tags & Pivot
    selectedMonturas = [];
    renderMonturaTags();
    
    // 3. Populate Monturas Pivot Dropdown
    const smPivot = getEl('sel_montura_pivot');
    if (smPivot) {
        smPivot.innerHTML = '<option value="">Seleccionar Montura</option>';
        [...monturasList].sort(compareMonturaNames).forEach(m => {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.text = m.name;
            opt.dataset.price = m.price;
            smPivot.appendChild(opt);
        });
    }
    
    // Reset Result
    const cDataInput = getEl('c_data');
    if (cDataInput) cDataInput.value = '';
    
    // Reset Otros
    const cOthers = getEl('c_others');
    if(cOthers) {
        cOthers.value = '';
    }
    // Reset Vendedora
    const selVendedora = getEl('sel_vendedora');
    if(selVendedora) selVendedora.value = '';

    // Reset Laboratorio
    const selLaboratorio = getEl('sel_laboratorio');
    if(selLaboratorio) selLaboratorio.value = '';
    selectedLaboratorios = [];
    renderLaboratorioTags();
    
    // Reset Consulta
    const selConsulta = getEl('sel_consulta');
    if(selConsulta) selConsulta.value = '';

    // FINAL SYNC
    updatePurchaseDataString();
}

function renderMonturaTags() {
    const monturasTagsContainer = getEl('selected_monturas_tags');
    if (!monturasTagsContainer) return;
    monturasTagsContainer.innerHTML = '';
    
    selectedMonturas.forEach((m, index) => {
        const tag = document.createElement('div');
        tag.className = 'montura-tag';
        tag.style.cssText = 'background: #ebf8ff; color: #2b6cb0; border: 1px solid #bee3f8; padding: 4px 10px; border-radius: 20px; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; border-bottom: 2px solid #90cdf4;';
        
        tag.innerHTML = `
            <i class='bx bx-glasses' style='font-size: 16px;'></i>
            <span>${m.name}</span>
            <i class='bx bx-x' style='cursor: pointer; font-size: 18px; color: #c53030; background: #fff5f5; border-radius: 50%;' onclick="removeMonturaTag(${index})"></i>
        `;
        monturasTagsContainer.appendChild(tag);
    });
    updatePurchaseDataString();
}

window.removeMonturaTag = function(index) {
    selectedMonturas.splice(index, 1);
    const monturaPriceInput = getEl('c_montura_price');
    if (monturaPriceInput) {
        const subtotal = selectedMonturas.reduce((sum, montura) => sum + (Number(montura.price) || 0), 0);
        monturaPriceInput.value = subtotal > 0 ? subtotal.toFixed(2) : '';
        calculateSaleTotalFromProducts();
    }
    renderMonturaTags();
};

function renderLaboratorioTags() {
    const laboratorioTagsContainer = getEl('selected_laboratorios_tags');
    if (!laboratorioTagsContainer) return;
    laboratorioTagsContainer.innerHTML = '';

    selectedLaboratorios.forEach((lab, index) => {
        const tag = document.createElement('div');
        tag.className = 'laboratorio-tag';
        tag.style.cssText = 'background: #eefbf5; color: #2f7d56; border: 1px solid #bfe7d3; padding: 4px 10px; border-radius: 20px; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; border-bottom: 2px solid #90d9b3;';

        tag.innerHTML = `
            <i class='bx bx-test-tube' style='font-size: 16px;'></i>
            <span>${lab}</span>
            <i class='bx bx-x' style='cursor: pointer; font-size: 18px; color: #c53030; background: #fff5f5; border-radius: 50%;' onclick="removeLaboratorioTag(${index})"></i>
        `;
        laboratorioTagsContainer.appendChild(tag);
    });
    updatePurchaseDataString();
}

window.removeLaboratorioTag = function(index) {
    selectedLaboratorios.splice(index, 1);
    renderLaboratorioTags();
    const labSelect = getEl('sel_laboratorio');
    if (labSelect) labSelect.value = '';
};

function addSelectedLaboratorio(labName) {
    const normalized = (labName || '').trim();
    if (!normalized) return;
    if (!selectedLaboratorios.includes(normalized)) {
        selectedLaboratorios.push(normalized);
    }
    renderLaboratorioTags();
    const labSelect = getEl('sel_laboratorio');
    if (labSelect) labSelect.value = '';
}

const sLab = getEl('sel_laboratorio');
if(sLab) {
    sLab.addEventListener('change', function() {
        if (this.value) {
            addSelectedLaboratorio(this.value);
        }
    });
}

const smPivotEl = getEl('sel_montura_pivot');
if(smPivotEl) {
    smPivotEl.addEventListener('change', function() {
        if (this.selectedIndex > 0) {
            const id = this.value;
            const name = this.options[this.selectedIndex].text;
            const price = Number(this.options[this.selectedIndex].dataset.price);
            const cmPrice = getEl('c_montura_price');

            // Avoid duplicates in tag list
            if (!selectedMonturas.some(m => m.id === id)) {
                selectedMonturas.push({ id, name, price: Number.isFinite(price) ? price : 0 });
                if (cmPrice) {
                    const subtotal = selectedMonturas.reduce((sum, montura) => sum + (Number(montura.price) || 0), 0);
                    cmPrice.value = subtotal > 0 ? subtotal.toFixed(2) : '';
                    calculateSaleTotalFromProducts();
                }
                renderMonturaTags();
            }
            
            updatePurchaseDataString();
            this.selectedIndex = 0; // Reset pivot
        }
    });
}

// Helper to toggle dropdowns
function toggleProductSelection(enable) {
    const clName = getEl('c_luna_name');
    const clMeas = getEl('c_luna_measure');
    const clPrice = getEl('c_luna_price');
    const smPiv = getEl('sel_montura_pivot');
    const cmPrice = getEl('c_montura_price');
    const mtTagsCont = getEl('selected_monturas_tags');

    if(clName) clName.disabled = !enable;
    if(clMeas) clMeas.disabled = !enable;
    if(clPrice) clPrice.disabled = !enable;
    if(smPiv) smPiv.disabled = !enable;
    if(cmPrice) cmPrice.disabled = !enable;
    
    // Tags can still be removed if enabled
    if (mtTagsCont) {
        mtTagsCont.style.pointerEvents = enable ? 'auto' : 'none';
        mtTagsCont.style.opacity = enable ? '1' : '0.6';
    }
    
    if(enable) {
        updatePurchaseDataString();
    }
}

// Listeners for other inputs
const sCons = getEl('sel_consulta');
if(sCons) sCons.addEventListener('change', updatePurchaseDataString);
const cOth = getEl('c_others');
if(cOth) cOth.addEventListener('input', updatePurchaseDataString);
const sVend = getEl('sel_vendedora');
if(sVend) sVend.addEventListener('change', updatePurchaseDataString);

// Split Payment Toggle Logic
const chkSplitPayment = document.getElementById('chk_split_payment');
const splitPaymentContainer = document.getElementById('split_payment_container');
const singlePaymentContainer = document.getElementById('single_payment_container');
// Split Payment Toggle Logic
const ckSplitPayment = getEl('chk_split_payment');
if (ckSplitPayment) {
    ckSplitPayment.addEventListener('change', function() {
        const spPContainer = getEl('split_payment_container');
        const snPContainer = getEl('single_payment_container');
        const cpMethod = getEl('c_payment_method');
        if (this.checked) {
            if (spPContainer) spPContainer.style.display = 'block';
            if (snPContainer) snPContainer.style.display = 'none';
            if (cpMethod) cpMethod.required = false;
        } else {
            if (spPContainer) spPContainer.style.display = 'none';
            if (snPContainer) snPContainer.style.display = 'block';
            if (cpMethod) cpMethod.required = true;
        }
    });
}


// Listeners for Luna inputs
const cIdInp = getEl('c_id');
if(cIdInp) cIdInp.addEventListener('input', updatePurchaseDataString);
const cLNameInp = getEl('c_luna_name');
if(cLNameInp) cLNameInp.addEventListener('input', updatePurchaseDataString);
const cLMInp = getEl('c_luna_measure');
if(cLMInp) cLMInp.addEventListener('input', updatePurchaseDataString);
prescriptionFieldIds.forEach(id => {
    const input = getEl(id);
    if (input) {
        input.addEventListener('input', syncPrescriptionMeasure);
        input.addEventListener('change', syncPrescriptionMeasure);
    }
});
const cLPriceInp = getEl('c_luna_price');
if(cLPriceInp) cLPriceInp.addEventListener('input', () => {
    calculateSaleTotalFromProducts();
    updatePurchaseDataString();
});
const cMPriceInp = getEl('c_montura_price');
if(cMPriceInp) cMPriceInp.addEventListener('input', () => {
    calculateSaleTotalFromProducts();
    updatePurchaseDataString();
});


function updatePurchaseDataString() {
    const sConsulta = getEl('sel_consulta');
    const clnName = getEl('c_luna_name');
    const clnMeasure = getEl('c_luna_measure');
    const clnPrice = getEl('c_luna_price');
    const cmPrice = getEl('c_montura_price');
    const cOtherFields = getEl('c_others');
    const sVendedora = getEl('sel_vendedora');
    const sLaboratorio = getEl('sel_laboratorio');
    const cDI = getEl('c_data');

    const consulta = sConsulta ? sConsulta.value : '';
    
    let lunaName = clnName ? clnName.value.trim() : '';
    if (lunaName && clnPrice && clnPrice.value) {
        lunaName += ` (S/. ${parseFloat(clnPrice.value).toFixed(2)})`;
    }
    
    const measure = clnMeasure ? clnMeasure.value : '';
    const laboratorio = selectedLaboratorios.length > 0
        ? selectedLaboratorios.join(', ')
        : (sLaboratorio ? sLaboratorio.value : '');
    
    let monturasText = selectedMonturas.length > 0 ? selectedMonturas.map(m => m.name).join(', ') : '';
    if (monturasText && cmPrice && cmPrice.value) {
        monturasText += ` (S/. ${parseFloat(cmPrice.value).toFixed(2)})`;
    }
    
    const others = cOtherFields ? cOtherFields.value : '';
    const vendedora = sVendedora ? sVendedora.value : '';
    
    if (cDI) {
        cDI.value = `${lunaName}|${measure}|${laboratorio}|${monturasText}|${consulta}|${others}|${vendedora}`;
    }
}

// Edit Mode - Load existing data string back into dropdowns (Best Effort)
// Since the string is constructed, we can try to deconstruct it or just let user re-select.
// For now, let's keep it simple: If editing, we might just show the string.
// BUT, user asked for this flow.
// Strategy: When editing, try to match text. If not perfect match, just show string in readonly?
// Actually the request implies using this for CREATION.
// For editing, let's just clear dropdowns or try to match.


// Close Modal Client
const cBClnt = document.querySelector('.client-close');
if(cBClnt) {
    cBClnt.addEventListener('click', () => {
        const mClnt = getEl('addClientModal');
        if (mClnt) mClnt.style.display = 'none';
    });
}

// Close outside click
window.addEventListener('click', (e) => {
    const mClntModal = getEl('addClientModal');
    if (mClntModal && e.target == mClntModal) {
        mClntModal.style.display = 'none';
    }
});

// Helper: Get Status Badge HTML
function getStatusBadge(total, advance) {
    const balance = total - advance;
    if (balance <= 0) {
        return '<span class="status-badge status-paid">PAGADO</span>';
    } else if (advance > 0) {
        return '<span class="status-badge status-advance">ADELANTO</span>';
    } else {
        return '<span class="status-badge status-pending">PENDIENTE</span>';
    }
}

// Helper: Find expense row by linked client ID
function findExpenseByLinkedId(clientId) {
    if (!tableBodyExpenses || !clientId) return null;
    const rows = tableBodyExpenses.querySelectorAll('tr');
    for (const row of rows) {
        const linkedIdInput = row.querySelector('.raw-linked-client-id');
        if (linkedIdInput && linkedIdInput.value === clientId) {
            return row;
        }
    }
    return null;
}

// ==========================================
// CRUD LOGIC FOR CLIENTS & SALES
// ==========================================
if(addFormClient) {
    addFormClient.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingClientSale) return;
        isSavingClientSale = true;

        const submitButton = addFormClient.querySelector('button[type="submit"]');
        const originalButtonText = submitButton ? submitButton.textContent : '';
        let saveLockReleased = false;
        const restoreSubmitButton = () => {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
                submitButton.removeAttribute('aria-busy');
            }
        };
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = isEditingClient ? 'Actualizando...' : 'Registrando...';
            submitButton.setAttribute('aria-busy', 'true');
        }
        
        const id_venta = document.getElementById('c_id').value.trim(); // User manually enters Venta ID
        const dateRaw = document.getElementById('c_date').value;
        const name = document.getElementById('c_name').value.trim();
        const phone = document.getElementById('c_phone').value.trim();
        const warranty = readWarrantyForm();
        // In warranty mode products are ignored: no lens record, consultation or frame stock change.
        const data = warranty.isWarranty ? buildWarrantyPurchaseData() : document.getElementById('c_data').value;
        // A warranty never records a client payment: total and advance are always 0.
        const totalRaw = warranty.isWarranty ? '0' : document.getElementById('c_total').value;
        const advanceRaw = warranty.isWarranty ? '0' : document.getElementById('c_advance').value;
        const total = Number(totalRaw);
        const advance = Number(advanceRaw);
        const balance = total - advance;

        const rejectSale = async (message) => {
            await showCustomAlert(message, 'REVISAR DATOS');
            isSavingClientSale = false;
            restoreSubmitButton();
        };

        if (!name) {
            await rejectSale('Ingresa el nombre completo del cliente.');
            return;
        }
        if (!totalRaw || !Number.isFinite(total) || total < 0) {
            await rejectSale('El monto total debe ser un importe válido igual o mayor que cero.');
            return;
        }
        if (!advanceRaw || !Number.isFinite(advance) || advance < 0) {
            await rejectSale('El adelanto debe ser un importe válido igual o mayor que cero.');
            return;
        }
        if (advance > total) {
            await rejectSale('El adelanto no puede ser mayor que el monto total.');
            return;
        }
        if (warranty.isWarranty && isEditingClient && initialAdvanceOnEdit > 0) {
            await rejectSale('Esta venta tiene pagos registrados, así que no se puede convertir en garantía. Registra la garantía como una nota nueva.');
            return;
        }
        if (warranty.isWarranty && warranty.costRaw !== '' && (!Number.isFinite(warranty.cost) || warranty.cost < 0)) {
            await rejectSale('El costo de la garantía debe ser un importe válido igual o mayor que cero.');
            return;
        }
        
        // --- SPLIT PAYMENT LOGIC ---
        let paymentMethod = warranty.isWarranty ? '' : document.getElementById('c_payment_method').value;
        const chkSplit = document.getElementById('chk_split_payment');
        if (!warranty.isWarranty && chkSplit && chkSplit.checked) {
            const m1 = document.getElementById('split_method_1').value;
            const a1Raw = document.getElementById('split_amount_1').value;
            const m2 = document.getElementById('split_method_2').value;
            const a2Raw = document.getElementById('split_amount_2').value;
            const a1 = Number(a1Raw);
            const a2 = Number(a2Raw);

            if (!m1 || !m2 || !a1Raw || !a2Raw || !Number.isFinite(a1) || !Number.isFinite(a2) || a1 <= 0 || a2 <= 0) {
                await rejectSale('Selecciona los dos métodos e ingresa dos montos mayores que cero para el pago mixto.');
                return;
            }
            if (Math.abs((a1 + a2) - advance) > 0.009) {
                await rejectSale('Los montos del pago mixto deben sumar exactamente el adelanto.');
                return;
            }
            paymentMethod = `${m1}:${a1.toFixed(2)}|${m2}:${a2.toFixed(2)}`;
        } else if (advance > 0 && !paymentMethod) {
            await rejectSale('Selecciona el método de pago del adelanto.');
            return;
        }
        // ---------------------------

        const vendedora = document.getElementById('sel_vendedora').value;
        try {
            let saleId = null;
            const transactionOperations = [];
            if (isEditingClient && currentEditRowClient) {
                saleId = currentEditRowClient.getAttribute('data-id');
            } else {
                const { data: existingSales, error: existingSaleError } = await _supabase
                    .from('ventas')
                    .select('id')
                    .eq('codigo_venta', id_venta)
                    .limit(1);
                if (existingSaleError) throw existingSaleError;
                if (existingSales && existingSales.length > 0) {
                    throw new Error(`El código de venta ${id_venta} ya está registrado.`);
                }
            }

            // 1. Check/Insert Client
            let cliente_id;
            const { data: existingClients, error: clientFetchError } = await _supabase
                .from('clientes')
                .select('id')
                .eq('nombre', name)
                .limit(1);
            
            if (clientFetchError) throw clientFetchError;

            if (existingClients.length > 0) {
                cliente_id = existingClients[0].id;
                transactionOperations.push({
                    accion: 'actualizar',
                    tabla: 'clientes',
                    id: cliente_id,
                    datos: { celular: phone }
                });
            } else {
                transactionOperations.push({
                    accion: 'insertar',
                    tabla: 'clientes',
                    guardar_como: 'cliente',
                    datos: { nombre: name, celular: phone }
                });
                cliente_id = { __ref: 'cliente.id' };
            }

            // 2. Consultation to Expense logic (DO THIS BEFORE SALE TO GET ID)
            let egreso_id = isEditingClient ? originalEgresoId : null;
            const consultationPart = data.split('|')[4];
            const consultaName = consultationPart ? consultationPart.trim() : '';

            const doctorChanged = originalConsultaName !== consultaName;
            const isAmountChanged = isEditingClient && (initialAdvanceOnEdit !== advance || initialTotalOnEdit !== total);
            const dateChanged = originalSaleDate !== dateRaw;

            // REFINED LOGIC:
            // - If it's a PAYMENT (Amount changed), anchor the consultation to the originalSaleDate.
            // - If it's a CORRECTION (Amount NOT changed, but date changed), move it to dateRaw.
            // - If it's a NEW sale, use dateRaw.
            const targetConsultaDate = (isEditingClient && isAmountChanged) ? originalSaleDate : dateRaw;
            
            // Determine if we need to do any consultation logic (re-linking, cleanup, adding)
            const shouldWorkConsultation = !isEditingClient || doctorChanged || (dateChanged && !isAmountChanged);

            if (shouldWorkConsultation) {
                // CLEANUP OLD CONSULTATION IF (Doctor Changed OR (Date Changed AND NO Amount Change))
                if (isEditingClient && originalConsultaName && (doctorChanged || (dateChanged && !isAmountChanged))) {
                    const oldBaseCat = `Consulta ${originalConsultaName}`;
                    const { data: oldExp, error: oldExpError } = await _supabase
                        .from('egresos')
                        .select('id, categoria, monto')
                        .eq('fecha', originalSaleDate)
                        .ilike('categoria', `${oldBaseCat}%`)
                        .limit(1);
                    if (oldExpError) throw oldExpError;
                    
                    if (oldExp && oldExp.length > 0) {
                        const exp = oldExp[0];
                        const parsed = parseDoctorCategory(exp.categoria);
                        if (parsed && parsed.count > 1) {
                            const newCount = parsed.count - 1;
                            const unitPrice = (exp.monto || 0) / parsed.count;
                            transactionOperations.push({
                                accion: 'actualizar',
                                tabla: 'egresos',
                                id: exp.id,
                                datos: {
                                    categoria: `${parsed.baseName} (${newCount})`,
                                    descripcion: `Consultas agrupadas para ${originalConsultaName}`,
                                    monto: unitPrice * newCount
                                }
                            });
                        } else {
                            transactionOperations.push({
                                accion: 'eliminar',
                                tabla: 'egresos',
                                id: exp.id
                            });
                        }
                    }
                }

                // ADD NEW CONSULTATION
                if (consultaName && consultaName !== '') {
                    const baseCat = `Consulta ${consultaName}`;
                    // Search for an existing consultation expense for this doctor on the target date
                    const { data: existingExp, error: existingExpenseError } = await _supabase
                        .from('egresos')
                        .select('id, categoria, monto')
                        .eq('fecha', targetConsultaDate)
                        .ilike('categoria', `${baseCat}%`)
                        .limit(1);
                    if (existingExpenseError) throw existingExpenseError;
                    
                    if (existingExp && existingExp.length > 0) {
                        const exp = existingExp[0];
                        const parsed = parseDoctorCategory(exp.categoria);
                        const currentCount = parsed ? parsed.count : 1;
                        const newCount = currentCount + 1;
                        const unitPrice = (exp.monto || 0) / currentCount;
                        transactionOperations.push({
                            accion: 'actualizar',
                            tabla: 'egresos',
                            id: exp.id,
                            datos: {
                                categoria: `${baseCat} (${newCount})`,
                                descripcion: `Consultas agrupadas para ${consultaName}`,
                                monto: unitPrice * newCount
                            }
                        });
                        egreso_id = exp.id;
                    } else {
                        // Create new
                        const expenseCode = await generateExpenseCode();
                        transactionOperations.push({
                            accion: 'insertar',
                            tabla: 'egresos',
                            guardar_como: 'egreso_consulta',
                            datos: {
                                codigo: expenseCode,
                            fecha: targetConsultaDate,
                            categoria: `${baseCat} (1)`,
                            descripcion: `Consultas agrupadas para ${consultaName}`,
                            monto: 0,
                            metodo_pago: 'Efectivo'
                            }
                        });
                        egreso_id = { __ref: 'egreso_consulta.id' };
                    }
                } else {
                    // Doctor was removed
                    egreso_id = null;
                }
            }

            // 3. Luna Auto-Generation logic (DO THIS BEFORE SALE TO GET ID)
            let luna_id = null;
            const lunaName = data.split('|')[0];
            const lunaMeasure = data.split('|')[1];
            const lunaLaboratorio = data.split('|')[2];
            if (lunaName && lunaName.trim() !== '') {
                const lunaEntry = {
                    codigo: id_venta,
                    nombre: lunaName,
                    medida: lunaMeasure,
                    laboratorio: lunaLaboratorio || null,
                    fecha: dateRaw
                };
                if (isEditingClient && originalLunaId) {
                    transactionOperations.push({
                        accion: 'actualizar',
                        tabla: 'lunas',
                        id: originalLunaId,
                        datos: lunaEntry
                    });
                    luna_id = originalLunaId;
                } else {
                    const { data: existingLuna, error: lunaFetchError } = await _supabase
                        .from('lunas')
                        .select('id')
                        .eq('codigo', id_venta)
                        .limit(1);
                    if (lunaFetchError) throw lunaFetchError;

                    if (existingLuna && existingLuna.length > 0) {
                        transactionOperations.push({
                            accion: 'actualizar',
                            tabla: 'lunas',
                            id: existingLuna[0].id,
                            datos: lunaEntry
                        });
                        luna_id = existingLuna[0].id;
                    } else {
                        transactionOperations.push({
                            accion: 'insertar',
                            tabla: 'lunas',
                            guardar_como: 'luna',
                            datos: lunaEntry
                        });
                        luna_id = { __ref: 'luna.id' };
                    }
                }
            } else if (isEditingClient && originalLunaId) {
                transactionOperations.push({
                    accion: 'eliminar',
                    tabla: 'lunas',
                    id: originalLunaId
                });
            }

            // 3b. Warranty cost -> its own expense, linked to this note
            let garantia_egreso_id = isEditingClient ? originalGarantiaEgresoId : null;
            const warrantyCost = warranty.isWarranty && warranty.cost !== null ? warranty.cost : null;
            if (warrantyCost !== null && warrantyCost > 0) {
                const descriptionParts = [`Nota ${id_venta}`];
                if (warranty.notaOrigen) descriptionParts.push(`de nota ${warranty.notaOrigen}`);
                if (warranty.laboratorio) descriptionParts.push(warranty.laboratorio);
                if (warranty.motivo) descriptionParts.push(warranty.motivo);
                const warrantyExpense = {
                    fecha: dateRaw,
                    categoria: 'Garantía',
                    descripcion: descriptionParts.join(' - '),
                    monto: warrantyCost
                };
                if (garantia_egreso_id) {
                    transactionOperations.push({
                        accion: 'actualizar',
                        tabla: 'egresos',
                        id: garantia_egreso_id,
                        datos: warrantyExpense
                    });
                } else {
                    transactionOperations.push({
                        accion: 'insertar',
                        tabla: 'egresos',
                        guardar_como: 'egreso_garantia',
                        datos: { ...warrantyExpense, codigo: await generateExpenseCode(), metodo_pago: 'Efectivo' }
                    });
                    garantia_egreso_id = { __ref: 'egreso_garantia.id' };
                }
            } else if (garantia_egreso_id) {
                // No longer a warranty, or no cost: remove its expense
                transactionOperations.push({ accion: 'eliminar', tabla: 'egresos', id: garantia_egreso_id });
                garantia_egreso_id = null;
            }

            // 4. Insert/Update Sale
            // Collect ALL Montura IDs from the tags
            const monturaIdsArr = warranty.isWarranty ? [] : selectedMonturas.map(m => m.id);
            const currentMonturaIds = monturaIdsArr.join(',');

            const saleData = {
                codigo_venta: id_venta,
                cliente_id: cliente_id,
                montura_id: monturaIdsArr.length > 0 ? monturaIdsArr[0] : null, // Primary ID
                montura_ids: currentMonturaIds, // ALL IDs
                luna_id: luna_id,
                egreso_id: egreso_id,
                datos_compra: data,
                monto_total: total,
                adelanto: advance,
                saldo: balance,
                vendedora: vendedora || null,
                fecha: dateRaw,
                metodo_pago: paymentMethod,
                es_garantia: warranty.isWarranty,
                garantia_nota_origen: warranty.notaOrigen,
                garantia_laboratorio: warranty.laboratorio,
                garantia_motivo: warranty.motivo,
                garantia_costo: warrantyCost,
                garantia_egreso_id: garantia_egreso_id
            };

            if (isEditingClient && saleId) {
                transactionOperations.push({
                    accion: 'actualizar',
                    tabla: 'ventas',
                    id: saleId,
                    guardar_como: 'venta',
                    datos: saleData
                });

                // Reconcile ventas_pagos with new advance value
                // Sum all existing payments for this sale
                const { data: existingPayments, error: epErr } = await _supabase
                    .from('ventas_pagos')
                    .select('id, monto, fecha, creado_en')
                    .eq('venta_id', saleId)
                    .order('id', { ascending: true });

                if (epErr) throw epErr;

                // Initial payments share the sale's creation timestamp. Use that link both for
                // date corrections made now and to repair sales edited before this fix existed.
                const saleCreatedAtMs = Date.parse(originalSaleCreatedAt || '');
                if (dateRaw && (dateChanged || originalSaleCreatedAt)) {
                    (existingPayments || []).forEach(payment => {
                        const paymentCreatedAtMs = Date.parse(payment.creado_en || '');
                        const isInitialPayment = Number.isFinite(saleCreatedAtMs)
                            && Number.isFinite(paymentCreatedAtMs)
                            && Math.abs(paymentCreatedAtMs - saleCreatedAtMs) <= 60 * 1000;
                        const legacyDateMatch = dateChanged && payment.fecha === originalSaleDate;
                        if (payment.fecha !== dateRaw && (isInitialPayment || legacyDateMatch)) {
                            transactionOperations.push({
                                accion: 'actualizar',
                                tabla: 'ventas_pagos',
                                id: payment.id,
                                datos: { fecha: dateRaw }
                            });
                        }
                    });
                }

                const totalAlreadyPaid = existingPayments ? existingPayments.reduce((s, p) => s + Number(p.monto || 0), 0) : 0;
                const paymentDiff = Math.round((advance - totalAlreadyPaid) * 100) / 100; // Round to avoid float issues

                if (paymentDiff > 0.009) {
                    // New money added — record as new payment today
                    transactionOperations.push({
                        accion: 'insertar',
                        tabla: 'ventas_pagos',
                        datos: {
                            venta_id: saleId,
                            monto: paymentDiff,
                            fecha: getLocalDateString(),
                            metodo_pago: paymentMethod
                        }
                    });
                } else if (paymentDiff < -0.009) {
                    // Total was reduced — trim from the most recent payment record
                    let amountToRemove = Math.abs(paymentDiff);
                    const payments = existingPayments ? [...existingPayments].reverse() : [];
                    for (const p of payments) {
                        if (amountToRemove <= 0.009) break;
                        const paymentAmount = Number(p.monto || 0);
                        if (paymentAmount <= amountToRemove) {
                            transactionOperations.push({
                                accion: 'eliminar',
                                tabla: 'ventas_pagos',
                                id: p.id
                            });
                            amountToRemove -= paymentAmount;
                        } else {
                            transactionOperations.push({
                                accion: 'actualizar',
                                tabla: 'ventas_pagos',
                                id: p.id,
                                datos: { monto: parseFloat((Number(p.monto) - amountToRemove).toFixed(2)) }
                            });
                            amountToRemove = 0;
                        }
                    }
                    if (amountToRemove > 0.009) {
                        throw new Error('El historial de pagos no alcanza para ajustar el adelanto. No se guardó ningún cambio.');
                    }
                }
                // If paymentDiff ≈ 0, nothing to do
            } else {
                transactionOperations.push({
                    accion: 'insertar',
                    tabla: 'ventas',
                    guardar_como: 'venta',
                    datos: saleData
                });

                // Record initial payment in history
                if (advance > 0) {
                    transactionOperations.push({
                        accion: 'insertar',
                        tabla: 'ventas_pagos',
                        datos: {
                            venta_id: { __ref: 'venta.id' },
                            monto: advance,
                            fecha: dateRaw,
                            metodo_pago: paymentMethod
                        }
                    });
                }
            }

            // 5. Stock Management
            const wasEditingSale = isEditingClient;
            if (isEditingClient) {
                // Restore stock for OLD monturas list
                if (originalMonturaIds) {
                    const oldIds = originalMonturaIds.split(',').map(id => id.trim()).filter(Boolean);
                    for (const oid of oldIds) {
                        transactionOperations.push({ accion: 'ajustar_stock', tabla: 'monturas', id: oid, cantidad: 1 });
                    }
                } else if (originalMonturaId) {
                    // Fallback for legacy records
                    transactionOperations.push({ accion: 'ajustar_stock', tabla: 'monturas', id: originalMonturaId, cantidad: 1 });
                }

                // Deduct stock for NEW monturas list
                for (const nid of monturaIdsArr) {
                    transactionOperations.push({ accion: 'ajustar_stock', tabla: 'monturas', id: nid, cantidad: -1 });
                }
            } else {
                // New sale: deduct from all current frames
                for (const nid of monturaIdsArr) {
                    transactionOperations.push({ accion: 'ajustar_stock', tabla: 'monturas', id: nid, cantidad: -1 });
                }
            }

            const transactionResult = await executeSaleTransaction(transactionOperations);
            saleId = transactionResult.venta?.id || saleId;
            if (!saleId) throw new Error('La transacción terminó sin devolver el identificador de la venta.');

            isEditingClient = false;
            currentEditRowClient = null;
            originalMonturaId = null;
            originalMonturaIds = null;
            originalMonturaName = null;
            originalConsultaName = null;
            originalSaleDate = null;
            originalSaleCreatedAt = null;
            originalEgresoId = null;
            originalLunaId = null;
            originalGarantiaEgresoId = null;
            selectedMonturas = []; // CLEAR TAGS

            document.querySelector('#addClientModal h2').innerText = 'Agregar Nuevo Cliente';
            addFormClient.reset();
            setWarrantyFields(null);
            modalClient.style.display = 'none';

            const refreshResult = refreshSaleRelatedData().then(
                () => ({ error: null }),
                error => ({ error })
            );
            await showCustomAlert(
                wasEditingSale ? 'Venta actualizada correctamente.' : 'Venta realizada correctamente.',
                'VENTA GUARDADA'
            );
            isSavingClientSale = false;
            saveLockReleased = true;
            restoreSubmitButton();

            const { error: refreshError } = await refreshResult;
            if (refreshError) {
                console.error('Sale saved but related data refresh failed:', refreshError);
                await showCustomAlert(
                    'La venta se guardó, pero no se pudieron actualizar las listas. Recarga la página para ver los cambios.',
                    'VENTA GUARDADA'
                );
            }

        } catch (error) {
            console.error('Error saving client/sale:', error);
            await showCustomAlert('Error al guardar venta: ' + error.message, 'ERROR DE GUARDADO');
        } finally {
            if (!saveLockReleased) {
                isSavingClientSale = false;
                restoreSubmitButton();
            }
        }
    });
}

async function refreshSaleRelatedData() {
    await Promise.all([
        fetchClients(),
        fetchMonturas(),
        fetchExpenses(),
        fetchLunas()
    ]);
    updateFinancialDashboards();
}

async function executeSaleTransaction(operations) {
    const { data, error } = await _supabase.rpc('ejecutar_operaciones_venta', {
        p_operaciones: operations
    });
    if (error) {
        if (error.code === 'PGRST202' || error.code === '42883') {
            throw new Error('Falta aplicar la migración de transacciones en Supabase. No se guardaron cambios.');
        }
        throw error;
    }
    return data || {};
}

// Fetch Clients & Sales
async function fetchClients() {
    try {
        // Supabase can cap each response at 1000 rows; fetch every page so
        // the history and its client-side pagination include all sales.
        const pageSize = 1000;
        const data = [];
        for (let from = 0; ; from += pageSize) {
            const { data: page, error } = await _supabase
                .from('ventas')
                .select(`
                    *,
                    clientes (nombre, celular),
                    ventas_pagos (id)
                `)
                .order('codigo_venta', { ascending: false })
                .range(from, from + pageSize - 1);

            if (error) throw error;
            if (page) data.push(...page);
            if (!page || page.length < pageSize) break;
        }

        if (tableBodyClients) {
            tableBodyClients.innerHTML = '';
            data.forEach(v => {
                const dateParts = v.fecha.split('-');
                const dateDisplay = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
                const newRow = document.createElement('tr');
                newRow.setAttribute('data-id', v.id);
                newRow.dataset.saleCode = String(v.codigo_venta || '');
                newRow.innerHTML = `
                    <td>${v.codigo_venta}${getWarrantyBadge(v)}</td>
                    <td>${v.clientes?.nombre || 'N/A'}</td>
                    <td class="compact-cell">${formatPurchaseDataForDisplay(v.datos_compra)}${getWarrantyDetail(v)}</td>
                    <td>${v.clientes?.celular || ''}</td>
                    <td>${dateDisplay}</td>
                    <td>${formatCurrency(v.monto_total.toString())}</td>
                    <td>${formatCurrency(v.adelanto.toString())}</td>
                    <td>${formatCurrency(v.saldo.toString())}</td>
                    <td>${getStatusBadge(v.monto_total, v.adelanto)}</td>
                    <td>${formatPaymentMethodBadge(v.metodo_pago)}</td>
                    <td class="actions-cell">
                        <div class="actions-wrapper">
                            ${(v.saldo > 0 || (v.ventas_pagos && v.ventas_pagos.length > 1)) ? `<button class="icon-btn history-btn" title="Historial de Pagos" onclick="showPaymentHistory('${v.id}')"><i class='bx bx-history'></i></button>` : ''}
                            <button class="icon-btn edit-btn" title="Editar"><i class='bx bxs-edit-alt'></i></button>
                            <button class="icon-btn delete-btn" title="Eliminar"><i class='bx bxs-trash'></i></button>
                        </div>
                        <!-- Hidden data for summary modals -->
                        <input type="hidden" class="raw-date" value="${v.fecha}">
                        <input type="hidden" class="raw-data" value="${v.datos_compra}">
                        <input type="hidden" class="raw-advance" value="${v.adelanto}">
                        <input type="hidden" class="raw-total" value="${v.monto_total}">
                        <input type="hidden" class="raw-payment-method" value="${v.metodo_pago}">
                    </td>
                `;
                // Precompute searchable text for this row to avoid heavy DOM reads on first search
                try {
                    const parts = [];
                    parts.push(String(v.codigo_venta || ''));
                    parts.push(String(v.clientes?.nombre || ''));
                    parts.push(String(v.datos_compra || '').replace(/\|/g, ' '));
                    parts.push(String(v.clientes?.celular || ''));
                    parts.push(String(dateDisplay || ''));
                    parts.push(String(v.monto_total || ''));
                    parts.push(String(v.adelanto || ''));
                    parts.push(String(v.metodo_pago || ''));
                    parts.push(getWarrantySearchText(v));
                    newRow.dataset.searchText = parts.join(' ').toLowerCase();
                } catch (e) {
                    // if anything fails, fall back to using innerText (still ok)
                    newRow.dataset.searchText = newRow.innerText.toLowerCase();
                }

                tableBodyClients.appendChild(newRow);
            });
        }
    } catch (error) {
        console.error('Error fetching clients:', error);
    }
}

// Obtener la última venta desde Supabase (por `created_at`, con fallback por `codigo_venta`)
async function fetchLastSale() {
    try {
        // Intentar por created_at primero
        let { data, error } = await _supabase
            .from('ventas')
            .select(`*, clientes (nombre, celular), ventas_pagos (id)`)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        // Si no existe created_at o falla, intentar por codigo_venta (descendente)
        if (error || !data) {
            const res = await _supabase
                .from('ventas')
                .select(`*, clientes (nombre, celular), ventas_pagos (id)`)
                .order('codigo_venta', { ascending: false })
                .limit(1)
                .single();
            data = res.data;
            error = res.error;
        }

        if (error) throw error;

        const cliente = data.clientes?.nombre || 'N/A';
        const codigo = data.codigo_venta || '';
        const fecha = data.fecha || '';
        const total = formatCurrency((data.monto_total || 0).toString());

        const msg = `Última venta: ${codigo} — Cliente: ${cliente} — Fecha: ${fecha} — Total: ${total}`;
        if (typeof showCustomAlert === 'function') {
            await showCustomAlert(msg, 'Última Venta');
        } else {
            console.log(msg);
        }

        return data;
    } catch (err) {
        console.error('Error fetching last sale:', err);
        if (typeof showCustomAlert === 'function') await showCustomAlert('Error al obtener la última venta: ' + (err.message || err), 'ERROR');
        return null;
    }
}

// Hacer accesible para pruebas desde consola
window.fetchLastSale = fetchLastSale;

// Helper: buscar venta en la tabla del DOM (clientes)
function findSaleLocal(code) {
    if (!tableBodyClients) return null;
    const rows = tableBodyClients.getElementsByTagName('tr');
    for (let i = 0; i < rows.length; i++) {
        const cells = rows[i].getElementsByTagName('td');
        // Prefer the stored code: the visible cell may also contain the warranty "G" badge.
        const rowCode = rows[i].dataset.saleCode ?? (cells[0] ? cells[0].innerText : '');
        if (String(rowCode).trim() === String(code).trim()) {
            console.log('Venta encontrada en tabla (fila):', rows[i]);
            return rows[i];
        }
    }
    console.log('Venta no encontrada en la tabla local:', code);
    return null;
}

// Helper: buscar venta en Supabase por codigo_venta
async function findSaleRemote(code) {
    try {
        const { data, error } = await _supabase
            .from('ventas')
            .select('*, clientes(nombre, celular), ventas_pagos(id)')
            .eq('codigo_venta', String(code))
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            console.log('Venta no encontrada en Supabase:', code);
            return null;
        }
        console.log('Venta encontrada en Supabase:', data);
        return data;
    } catch (err) {
        console.error('Error buscando venta remota:', err);
        return null;
    }
}

window.findSaleLocal = findSaleLocal;
window.findSaleRemote = findSaleRemote;

// Payment History Modal Logic
const modalHistory = document.getElementById('paymentHistoryModal');
const closeBtnHistory = document.querySelector('.history-close');
const paymentEntryForm = document.getElementById('paymentEntryForm');
const btnOpenPaymentEntry = document.getElementById('btnOpenPaymentEntry');
const btnCancelPaymentEntry = document.getElementById('btnCancelPaymentEntry');
const paymentEntrySplitToggle = document.getElementById('paymentEntrySplitToggle');
const paymentEntrySplitFields = document.getElementById('paymentEntrySplitFields');
const paymentEntrySingleAmountGroup = document.getElementById('paymentEntrySingleAmountGroup');
const paymentEntrySingleMethodGroup = document.getElementById('paymentEntrySingleMethodGroup');
const paymentEntryError = document.getElementById('paymentEntryError');
let currentHistorySaleId = null;
let isSavingPaymentEntry = false;

if (closeBtnHistory) {
    closeBtnHistory.addEventListener('click', () => {
        modalHistory.style.display = 'none';
        if (paymentEntryForm) paymentEntryForm.hidden = true;
    });
}

if (btnOpenPaymentEntry && paymentEntryForm) {
    btnOpenPaymentEntry.addEventListener('click', () => {
        paymentEntryForm.reset();
        paymentEntryForm.hidden = false;
        paymentEntryError.hidden = true;
        paymentEntrySplitFields.hidden = true;
        paymentEntrySingleAmountGroup.hidden = false;
        paymentEntrySingleMethodGroup.hidden = false;
        document.getElementById('paymentEntryAmount').required = true;
        document.getElementById('paymentEntryMethod').required = true;
        document.getElementById('paymentEntryAmount1').required = false;
        document.getElementById('paymentEntryAmount2').required = false;
        document.getElementById('paymentEntryMethod1').required = false;
        document.getElementById('paymentEntryMethod2').required = false;
        paymentEntryForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
}

if (btnCancelPaymentEntry && paymentEntryForm) {
    btnCancelPaymentEntry.addEventListener('click', () => {
        paymentEntryForm.reset();
        paymentEntryForm.hidden = true;
        paymentEntryError.hidden = true;
    });
}

if (paymentEntrySplitToggle) {
    paymentEntrySplitToggle.addEventListener('change', () => {
        const useSplit = paymentEntrySplitToggle.checked;
        paymentEntrySplitFields.hidden = !useSplit;
        paymentEntrySingleAmountGroup.hidden = useSplit;
        paymentEntrySingleMethodGroup.hidden = useSplit;
        document.getElementById('paymentEntryAmount').required = !useSplit;
        document.getElementById('paymentEntryMethod').required = !useSplit;
        ['paymentEntryAmount1', 'paymentEntryAmount2', 'paymentEntryMethod1', 'paymentEntryMethod2'].forEach(id => {
            document.getElementById(id).required = useSplit;
        });
        paymentEntryError.hidden = true;
    });
}

window.showPaymentHistory = async function(ventaId) {
    try {
        // Fetch Sale Info
        const { data: sale, error: sError } = await _supabase
            .from('ventas')
            .select('*, clientes(nombre)')
            .eq('id', ventaId)
            .single();
        if (sError) throw sError;
        currentHistorySaleId = ventaId;

        // Fetch Payments
        const { data: payments, error: pError } = await _supabase
            .from('ventas_pagos')
            .select('*')
            .eq('venta_id', ventaId)
            .order('fecha', { ascending: true })
            .order('creado_en', { ascending: true });
        if (pError) throw pError;

        document.getElementById('historyClientName').innerText = `${sale.clientes.nombre} (Venta #${sale.codigo_venta})`;
        const tbody = document.querySelector('#paymentHistoryTable tbody');
        tbody.innerHTML = '';
        const paymentRows = payments || [];
        const paymentCount = document.getElementById('historyPaymentCount');
        if (paymentCount) paymentCount.innerText = `${paymentRows.length} ${paymentRows.length === 1 ? 'pago' : 'pagos'}`;

        const remainingBalance = Math.max(0, Number(sale.saldo || 0));
        if (btnOpenPaymentEntry) {
            btnOpenPaymentEntry.hidden = remainingBalance <= 0.009;
            btnOpenPaymentEntry.disabled = false;
        }
        document.getElementById('paymentEntryRemaining').innerText = formatCurrency(remainingBalance.toFixed(2));
        if (paymentEntryForm) paymentEntryForm.hidden = true;

        let totalPaid = 0;
        if (paymentRows.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="payment-history-empty">No hay pagos registrados para esta venta.</td></tr>';
        }
        paymentRows.forEach((p, index) => {
            totalPaid += Number(p.monto || 0);
            const dateParts = p.fecha.split('-');
            const dateDisplay = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${dateDisplay}</td>
                <td>${formatCurrency(p.monto.toString())}</td>
                <td>${formatPaymentMethodBadge(p.metodo_pago)}</td>
                <td>${index === 0 ? 'Adelanto inicial' : 'Abono'}</td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('histTotalSale').innerText = formatCurrency(sale.monto_total.toString());
        document.getElementById('histTotalPaid').innerText = formatCurrency(totalPaid.toString());
        document.getElementById('histBalance').innerText = formatCurrency(sale.saldo.toString());

        modalHistory.style.display = 'block';
    } catch (error) {
        console.error('Error fetching history:', error);
        await showCustomAlert('Error al cargar historial: ' + error.message, 'ERROR');
    }
};

if (paymentEntryForm) {
    paymentEntryForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (isSavingPaymentEntry) return;

        const submitButton = paymentEntryForm.querySelector('button[type="submit"]');
        const originalButtonText = submitButton?.textContent || 'Guardar pago';
        const showPaymentEntryError = message => {
            paymentEntryError.textContent = message;
            paymentEntryError.hidden = false;
        };

        if (!currentHistorySaleId) {
            showPaymentEntryError('No se identificó la venta. Cierra el historial y vuelve a abrirlo.');
            return;
        }

        isSavingPaymentEntry = true;
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = 'Guardando…';
        }
        paymentEntryError.hidden = true;
        let paymentCommitted = false;

        try {
            const { data: sale, error: saleError } = await _supabase
                .from('ventas')
                .select('id, monto_total, adelanto')
                .eq('id', currentHistorySaleId)
                .single();
            if (saleError) throw saleError;

            const total = Math.round(Number(sale.monto_total || 0) * 100) / 100;
            const paid = Math.round(Number(sale.adelanto || 0) * 100) / 100;
            const remaining = Math.round(Math.max(0, total - paid) * 100) / 100;
            if (remaining <= 0.009) {
                showPaymentEntryError('Esta venta ya está pagada.');
                return;
            }

            const paymentDate = getLocalDateString();
            const newPaymentRows = [];
            if (paymentEntrySplitToggle.checked) {
                const method1 = document.getElementById('paymentEntryMethod1').value;
                const method2 = document.getElementById('paymentEntryMethod2').value;
                const amount1Raw = document.getElementById('paymentEntryAmount1').value;
                const amount2Raw = document.getElementById('paymentEntryAmount2').value;
                const amount1 = Number(amount1Raw);
                const amount2 = Number(amount2Raw);

                if (!method1 || !method2 || method1 === method2 || !amount1Raw || !amount2Raw
                    || !Number.isFinite(amount1) || !Number.isFinite(amount2) || amount1 <= 0 || amount2 <= 0) {
                    showPaymentEntryError('Elige dos métodos distintos e ingresa dos importes mayores que cero.');
                    return;
                }
                const splitTotal = Math.round((amount1 + amount2) * 100) / 100;
                if (splitTotal > remaining + 0.009) {
                    showPaymentEntryError(`El abono no puede superar el saldo de ${formatCurrency(remaining.toFixed(2))}.`);
                    return;
                }
                newPaymentRows.push(
                    { venta_id: sale.id, monto: amount1, fecha: paymentDate, metodo_pago: method1 },
                    { venta_id: sale.id, monto: amount2, fecha: paymentDate, metodo_pago: method2 }
                );
            } else {
                const amountRaw = document.getElementById('paymentEntryAmount').value;
                const amount = Number(amountRaw);
                const method = document.getElementById('paymentEntryMethod').value;
                if (!amountRaw || !Number.isFinite(amount) || amount <= 0 || !method) {
                    showPaymentEntryError('Ingresa un importe válido y selecciona el método de pago.');
                    return;
                }
                const roundedAmount = Math.round(amount * 100) / 100;
                if (roundedAmount > remaining + 0.009) {
                    showPaymentEntryError(`El abono no puede superar el saldo de ${formatCurrency(remaining.toFixed(2))}.`);
                    return;
                }
                newPaymentRows.push({
                    venta_id: sale.id,
                    monto: roundedAmount,
                    fecha: paymentDate,
                    metodo_pago: method
                });
            }

            const paymentAmount = newPaymentRows.reduce((sum, payment) => sum + Number(payment.monto), 0);
            const newPaid = Math.round((paid + paymentAmount) * 100) / 100;
            const newBalance = Math.round(Math.max(0, total - newPaid) * 100) / 100;
            const operations = [{
                accion: 'actualizar',
                tabla: 'ventas',
                id: sale.id,
                datos: { adelanto: newPaid, saldo: newBalance }
            }, ...newPaymentRows.map(payment => ({
                accion: 'insertar',
                tabla: 'ventas_pagos',
                datos: payment
            }))];

            await executeSaleTransaction(operations);
            paymentCommitted = true;
            paymentEntryForm.reset();
            paymentEntryForm.hidden = true;
            await refreshSaleRelatedData();
            await window.showPaymentHistory(sale.id);
            await showCustomAlert(`Se registró el pago de ${formatCurrency(paymentAmount.toFixed(2))}.`, 'PAGO REGISTRADO');
        } catch (error) {
            console.error('Error recording payment:', error);
            if (paymentCommitted) {
                paymentEntryForm.hidden = true;
                await showCustomAlert('El pago se guardó, pero no se pudo actualizar la vista. Cierra y vuelve a abrir el historial.', 'PAGO REGISTRADO');
            } else {
                showPaymentEntryError(`No se registró el pago; no se modificó el saldo. ${error.message}`);
            }
        } finally {
            isSavingPaymentEntry = false;
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        }
    });
}

// Global delete for sales
window.deleteSale = async function(id) {
    if (await showCustomConfirm('¿Eliminar esta venta?', { title: 'ELIMINAR VENTA', confirmText: 'Eliminar', isDanger: true })) {
        try {
            const { data: sale, error: saleFetchError } = await _supabase
                .from('ventas')
                .select('*')
                .eq('id', id)
                .single();
            if (saleFetchError) throw saleFetchError;
            if (!sale) throw new Error('No se encontró la venta.');

            const operations = [];
            if (sale.garantia_egreso_id) {
                operations.push({ accion: 'eliminar', tabla: 'egresos', id: sale.garantia_egreso_id });
            }
            const idsToRestore = sale.montura_ids
                ? sale.montura_ids.split(',').map(value => value.trim()).filter(Boolean)
                : (sale.montura_id ? [sale.montura_id] : []);
            for (const monturaId of idsToRestore) {
                operations.push({ accion: 'ajustar_stock', tabla: 'monturas', id: monturaId, cantidad: 1 });
            }

            if (sale.luna_id) {
                operations.push({ accion: 'eliminar', tabla: 'lunas', id: sale.luna_id });
            } else if (sale.codigo_venta) {
                const { data: linkedLuna, error: lunaFetchError } = await _supabase
                    .from('lunas')
                    .select('id')
                    .eq('codigo', sale.codigo_venta)
                    .maybeSingle();
                if (lunaFetchError) throw lunaFetchError;
                if (linkedLuna) operations.push({ accion: 'eliminar', tabla: 'lunas', id: linkedLuna.id });
            }

            if (sale.egreso_id) {
                const { data: expense, error: expenseFetchError } = await _supabase
                    .from('egresos')
                    .select('id, categoria, monto')
                    .eq('id', sale.egreso_id)
                    .maybeSingle();
                if (expenseFetchError) throw expenseFetchError;

                if (expense) {
                    const purchaseParts = (sale.datos_compra || '').split('|');
                    const consultationName = (purchaseParts.length >= 7 ? purchaseParts[4] : purchaseParts[3] || '').trim();
                    const groupedConsultation = parseDoctorCategory(expense.categoria);
                    if (groupedConsultation && groupedConsultation.count > 1) {
                        const newCount = groupedConsultation.count - 1;
                        const unitPrice = Number(expense.monto || 0) / groupedConsultation.count;
                        operations.push({
                            accion: 'actualizar',
                            tabla: 'egresos',
                            id: expense.id,
                            datos: {
                                categoria: `${groupedConsultation.baseName} (${newCount})`,
                                descripcion: `Consultas agrupadas para ${consultationName || groupedConsultation.baseName.replace(/^Consulta\s+/, '')}`,
                                monto: unitPrice * newCount
                            }
                        });
                    } else {
                        operations.push({ accion: 'eliminar', tabla: 'egresos', id: expense.id });
                    }
                }
            }

            operations.push({ accion: 'eliminar', tabla: 'ventas', id });
            await executeSaleTransaction(operations);
            
            await refreshSaleRelatedData();
            await showCustomAlert('Venta eliminada correctamente.', 'ELIMINACIÓN COMPLETADA');
        } catch (error) {
            console.error('Error deleting sale transaction:', error);
            await showCustomAlert('No se eliminó la venta ni se modificó el stock. ' + error.message, 'NO SE PUDO ELIMINAR');
        }
    }
}

// Edit Sale Helper
window.editSale = async function(id) {
    try {
        const { data: v, error } = await _supabase
            .from('ventas')
            .select(`
                *,
                clientes (nombre, celular)
            `)
            .eq('id', id)
            .single();
        
        if (error) throw error;
        if (!v) {
            await showCustomAlert('No se encontró la venta', 'ERROR');
            return;
        }

        // Reset state and set edit mode
        isEditingClient = true;
        resetPrescriptionFields();
        currentEditRowClient = document.querySelector(`tr[data-id="${id}"]`);
        
        // Store original values for comparison during save
        originalSaleDate = v.fecha || '';
        originalSaleCreatedAt = v.created_at || '';
        originalEgresoId = v.egreso_id || null;
        originalLunaId = v.luna_id || null;
        originalMonturaId = v.montura_id || null;
        originalMonturaIds = v.montura_ids || '';
        originalGarantiaEgresoId = v.garantia_egreso_id || null;
        setWarrantyFields(v);

        // Populate basic fields
        document.getElementById('c_id').value = v.codigo_venta || '';
        document.getElementById('c_name').value = v.clientes?.nombre || '';
        document.getElementById('c_phone').value = v.clientes?.celular || '';
        document.getElementById('c_date').value = v.fecha || '';
        document.getElementById('c_total').value = v.monto_total || 0;
        document.getElementById('c_advance').value = v.adelanto || 0;
        document.getElementById('c_payment_method').value = v.metodo_pago || '';
        document.getElementById('sel_vendedora').value = v.vendedora || '';

        // Store initial values for change tracking
        initialTotalOnEdit = parseFloat(v.monto_total) || 0;
        initialAdvanceOnEdit = parseFloat(v.adelanto) || 0;

        // Parse and populate purchase data
        const datosCompra = v.datos_compra || '';
        const parts = datosCompra.split('|');
        
        if (parts.length >= 7) {
            document.getElementById('c_luna_name').value = parts[0]?.trim() || '';
            document.getElementById('c_luna_measure').value = parts[1]?.trim() || '';
            selectedLaboratorios = [];
            const labsText = (parts[2] || '').trim();
            if (labsText) {
                selectedLaboratorios = labsText.split(',').map(l => l.trim()).filter(Boolean);
            }
            renderLaboratorioTags();
            document.getElementById('sel_consulta').value = parts[4]?.trim() || '';
            originalConsultaName = parts[4]?.trim() || '';
            document.getElementById('c_others').value = parts[5]?.trim() || '';
        } else if (parts.length >= 5) {
            document.getElementById('c_luna_name').value = parts[0]?.trim() || '';
            document.getElementById('c_luna_measure').value = parts[1]?.trim() || '';
            selectedLaboratorios = [];
            renderLaboratorioTags();
            document.getElementById('sel_consulta').value = parts[3]?.trim() || '';
            originalConsultaName = parts[3]?.trim() || '';
            document.getElementById('c_others').value = parts[4]?.trim() || '';
        } else if (parts.length >= 4) {
            // Fallback for older format
            document.getElementById('c_luna_name').value = parts[0]?.trim() || '';
            document.getElementById('c_luna_measure').value = parts[1]?.trim() || '';
            selectedLaboratorios = [];
            const labsText = (parts[2] || '').trim();
            if (labsText) {
                selectedLaboratorios = labsText.split(',').map(l => l.trim()).filter(Boolean);
            }
            renderLaboratorioTags();
            document.getElementById('sel_consulta').value = parts[3]?.trim() || '';
            originalConsultaName = parts[3]?.trim() || '';
        }

        const savedLensPrice = extractPriceFromPurchaseText(parts[0]);
        document.getElementById('c_luna_name').value = savedLensPrice.name;
        document.getElementById('c_luna_price').value = savedLensPrice.price;
        if (parts.length >= 7) {
            const savedFramePrice = extractPriceFromPurchaseText(parts[3]);
            document.getElementById('c_montura_price').value = savedFramePrice.price;
        } else {
            document.getElementById('c_montura_price').value = '';
        }

        restorePrescriptionFields(document.getElementById('c_luna_measure').value);

        // Load and reconstruct monturas tags
        selectedMonturas = [];
        if (v.montura_ids && v.montura_ids.trim() !== '') {
            const ids = v.montura_ids.split(',').filter(id => id.trim());
            ids.forEach(mid => {
                const match = monturasList.find(m => m.id == mid.trim());
                if (match) selectedMonturas.push(match);
            });
        } else if (v.montura_id) {
            const match = monturasList.find(m => m.id == v.montura_id);
            if (match) selectedMonturas.push(match);
        }
        
        renderMonturaTags();

        // Handle payment method (split or single)
        const isSplit = (v.metodo_pago || '').includes('|');
        const chkSplitPayment = document.getElementById('chk_split_payment');
        const splitPaymentContainer = document.getElementById('split_payment_container');
        const singlePaymentContainer = document.getElementById('single_payment_container');

        if (isSplit) {
            if (chkSplitPayment) chkSplitPayment.checked = true;
            if (splitPaymentContainer) splitPaymentContainer.style.display = 'block';
            if (singlePaymentContainer) singlePaymentContainer.style.display = 'none';
            
            const paymentParts = v.metodo_pago.split('|');
            if (paymentParts[0]) {
                const [m1, a1] = paymentParts[0].split(':');
                document.getElementById('split_method_1').value = m1 || '';
                document.getElementById('split_amount_1').value = parseFloat(a1 || 0).toFixed(2);
            }
            if (paymentParts[1]) {
                const [m2, a2] = paymentParts[1].split(':');
                document.getElementById('split_method_2').value = m2 || '';
                document.getElementById('split_amount_2').value = parseFloat(a2 || 0).toFixed(2);
            }
        } else {
            if (chkSplitPayment) chkSplitPayment.checked = false;
            if (splitPaymentContainer) splitPaymentContainer.style.display = 'none';
            if (singlePaymentContainer) singlePaymentContainer.style.display = 'block';
        }

        // Final sync to ensure all data is consistent
        updatePurchaseDataString();
        calculateBalance();

        // Open modal
        document.querySelector('#addClientModal h2').innerText = 'Editar venta';
        modalClient.style.display = 'block';

    } catch (error) {
        console.error('Error loading sale for edit:', error);
        await showCustomAlert('Error al cargar la venta: ' + error.message, 'ERROR DE CARGA');
    }
}
// End of Sales Logic

// Delete & Edit Logic for Sales
if(tableBodyClients) {
    tableBodyClients.addEventListener('click', async (e) => {
        // Keep one deletion path so a click cannot restore stock twice.
        const deleteButton = e.target.closest('.delete-btn');
        if(deleteButton) {
            const row = deleteButton.closest('tr');
            const saleId = row?.getAttribute('data-id');
            if (saleId) await window.deleteSale(saleId);
            else await showCustomAlert('Error: No se encontró el ID de la venta', 'ERROR');
        }
        
        // Edit - Delegate to window.editSale
        if(e.target.closest('.edit-btn')) {
            const row = e.target.closest('tr');
            const saleId = row.getAttribute('data-id');
            
            // Use the improved editSale function from Supabase
            if (saleId) {
                await window.editSale(saleId);
            } else {
                await showCustomAlert('Error: No se encontró el ID de la venta', 'ERROR');
            }
        }
    });
}

// Search Logic for Clients (optimized): support both date and text search
const searchClientTextInput = document.getElementById('searchClientTextInput');
const searchClientDateInput = document.getElementById('searchClientInput');
const btnClearDateFilter = document.getElementById('btnClearDateFilter');

if ((searchClientTextInput || searchClientDateInput) && tableBodyClients) {
    let clientTimer = null;
    let lastRemoteQuery = null;
    let remoteSearchSequence = 0;
    let currentDateFilter = null; // Track current date filter

    // Helper: render a table row element from a sale object (from Supabase)
    function renderClientRowFromSale(v, isTemp = false) {
        const dateParts = (v.fecha || '').split('-');
        const dateDisplay = dateParts.length === 3 ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` : (v.fecha || '');
        const newRow = document.createElement('tr');
        if (v.id) newRow.setAttribute('data-id', v.id);
        newRow.dataset.saleCode = String(v.codigo_venta || '');
        if (isTemp) newRow.setAttribute('data-temp', 'true');
        newRow.innerHTML = `
            <td>${v.codigo_venta || ''}${getWarrantyBadge(v)}</td>
            <td>${v.clientes?.nombre || 'N/A'}</td>
            <td class="compact-cell">${formatPurchaseDataForDisplay(v.datos_compra)}${getWarrantyDetail(v)}</td>
            <td>${v.clientes?.celular || ''}</td>
            <td>${dateDisplay}</td>
            <td>${formatCurrency((v.monto_total || 0).toString())}</td>
            <td>${formatCurrency((v.adelanto || 0).toString())}</td>
            <td>${formatCurrency((v.saldo || 0).toString())}</td>
            <td>${getStatusBadge(v.monto_total || 0, v.adelanto || 0)}</td>
            <td>${formatPaymentMethodBadge(v.metodo_pago || '')}</td>
            <td class="actions-cell">
                <div class="actions-wrapper">
                    <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                    <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                </div>
                <input type="hidden" class="raw-date" value="${v.fecha || ''}">
                <input type="hidden" class="raw-data" value="${(v.datos_compra || '')}">
                <input type="hidden" class="raw-advance" value="${v.adelanto || 0}">
                <input type="hidden" class="raw-total" value="${v.monto_total || 0}">
                <input type="hidden" class="raw-payment-method" value="${v.metodo_pago || ''}">
            </td>
        `;

        // Precompute searchable text
        try {
            const parts = [];
            parts.push(String(v.codigo_venta || ''));
            parts.push(String(v.clientes?.nombre || ''));
            parts.push(String(v.datos_compra || '').replace(/\|/g, ' '));
            parts.push(String(v.clientes?.celular || ''));
            parts.push(String(dateDisplay || ''));
            parts.push(String(v.monto_total || ''));
            parts.push(String(v.adelanto || ''));
            parts.push(String(v.metodo_pago || ''));
            parts.push(getWarrantySearchText(v));
            newRow.dataset.searchText = parts.join(' ').toLowerCase();
            newRow.dataset.rawDate = v.fecha || ''; // Store raw date for filtering
        } catch (e) {
            newRow.dataset.searchText = newRow.innerText.toLowerCase();
            newRow.dataset.rawDate = '';
        }

        return newRow;
    }

    function filterClientsTable(textFilter, dateFilter) {
        // Remove any previous temporary rows
        const prevTemps = tableBodyClients.querySelectorAll('tr[data-temp="true"]');
        prevTemps.forEach(t => t.remove());

        // If date filter is active, use only date
        if (dateFilter) {
            currentDateFilter = dateFilter;
            btnClearDateFilter.style.display = 'inline-block';
            
            // Filter local rows by exact date match
            filterTableRowsInBatches(
                tableBodyClients,
                row => (row.dataset.rawDate || '') === dateFilter
            );
            
            // Fetch remote sales for this date
            (async () => {
                try {
                    const { data: remoteSales, error } = await _supabase
                        .from('ventas')
                        .select(`
                            *,
                            clientes (nombre, celular),
                            ventas_pagos (id)
                        `)
                        .eq('fecha', dateFilter)
                        .order('codigo_venta', { ascending: true });

                    if (error) {
                        console.error('Error fetching sales by date:', error);
                        return;
                    }

                    const localSaleIds = new Set(
                        Array.from(tableBodyClients.querySelectorAll('tr[data-id]'))
                            .map(row => row.getAttribute('data-id'))
                    );

                    (remoteSales || []).forEach(sale => {
                        if (!localSaleIds.has(String(sale.id))) {
                            const remoteRow = renderClientRowFromSale(sale, true);
                            remoteRow.style.display = '';
                            tableBodyClients.appendChild(remoteRow);
                        }
                    });
                } catch (err) {
                    console.error('Error in date filter:', err);
                }
            })();
        } else {
            // Text search mode
            currentDateFilter = null;
            btnClearDateFilter.style.display = 'none';
            
            const filterLower = (textFilter || '').trim().toLowerCase();
            
            // Show/hide rows based on searchable text
            filterTableRowsInBatches(tableBodyClients, row => {
                let text = row.dataset.searchText;
                if (!text) {
                    const cells = row.getElementsByTagName('td');
                    const parts = [];
                    if (cells[0]) parts.push(cells[0].innerText.toLowerCase());
                    if (cells[1]) parts.push(cells[1].innerText.toLowerCase());
                    if (cells[2]) parts.push(cells[2].innerText.toLowerCase());
                    if (cells[4]) parts.push(cells[4].innerText.toLowerCase());
                    if (cells[8]) parts.push(cells[8].innerText.toLowerCase());
                    text = parts.join(' ');
                    row.dataset.searchText = text;
                }
                return filterLower === '' || text.indexOf(filterLower) > -1;
            });

            // If filter looks like a numeric code, search remotely
            if (filterLower !== '' && /^\d+$/.test(filterLower)) {
                const codeMatch = tableBodyClients.querySelector(
                    `tr[data-sale-code="${filterLower}"]`
                );

                if (!codeMatch && lastRemoteQuery !== filterLower) {
                    lastRemoteQuery = filterLower;
                    (async () => {
                        const remote = await findSaleRemote(filterLower);
                        if (remote) {
                            const tempRow = renderClientRowFromSale(remote, true);
                            tableBodyClients.prepend(tempRow);
                        }
                    })();
                }
            } else {
                lastRemoteQuery = null;

                if (filterLower !== '') {
                    const currentSearchSequence = ++remoteSearchSequence;
                    (async () => {
                        const localSaleIds = new Set(
                            Array.from(tableBodyClients.querySelectorAll('tr[data-id]'))
                                .map(row => row.getAttribute('data-id'))
                        );

                        // Search 1: By client name
                        const { data: matchingClients, error: clientsError } = await _supabase
                            .from('clientes')
                            .select('id')
                            .ilike('nombre', `%${filterLower}%`)
                            .limit(100);

                        if (clientsError || currentSearchSequence !== remoteSearchSequence) return;

                        const clientIds = (matchingClients || []).map(client => client.id);
                        
                        // Search 2: By montura (datos_compra)
                        const { data: salesByMontura, error: monturaError } = await _supabase
                            .from('ventas')
                            .select(`
                                *,
                                clientes (nombre, celular),
                                ventas_pagos (id)
                            `)
                            .ilike('datos_compra', `%${filterLower}%`)
                            .order('codigo_venta', { ascending: true })
                            .limit(100);

                        if (monturaError || currentSearchSequence !== remoteSearchSequence) return;

                        const allRemoteSales = [];
                        
                        if (clientIds.length > 0) {
                            const { data: salesByClient, error: salesError } = await _supabase
                                .from('ventas')
                                .select(`
                                    *,
                                    clientes (nombre, celular),
                                    ventas_pagos (id)
                                `)
                                .in('cliente_id', clientIds)
                                .order('codigo_venta', { ascending: true });

                            if (!salesError && salesByClient) {
                                allRemoteSales.push(...salesByClient);
                            }
                        }
                        
                        if (salesByMontura) {
                            allRemoteSales.push(...salesByMontura);
                        }

                        const seenSales = new Set();
                        allRemoteSales.forEach(sale => {
                            const saleId = String(sale.id);
                            if (!seenSales.has(saleId) && !localSaleIds.has(saleId)) {
                                seenSales.add(saleId);
                                const remoteRow = renderClientRowFromSale(sale, true);
                                remoteRow.style.display = '';
                                tableBodyClients.appendChild(remoteRow);
                            }
                        });
                    })();
                } else {
                    remoteSearchSequence++;
                }
            }
        }
    }

    // Event listener for text search input
    if (searchClientTextInput) {
        searchClientTextInput.addEventListener('input', function () {
            clearTimeout(clientTimer);
            const textVal = this.value;
            clientTimer = setTimeout(() => filterClientsTable(textVal, searchClientDateInput?.value || null), 300);
        });

        searchClientTextInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                clearTimeout(clientTimer);
                filterClientsTable(this.value, searchClientDateInput?.value || null);
            }
        });
    }

    // Event listener for date picker
    if (searchClientDateInput) {
        searchClientDateInput.addEventListener('change', function () {
            clearTimeout(clientTimer);
            const dateVal = this.value;
            // Clear text search when date is selected
            if (searchClientTextInput) searchClientTextInput.value = '';
            filterClientsTable('', dateVal || null);
        });
    }

    // Clear date filter button
    if (btnClearDateFilter) {
        btnClearDateFilter.addEventListener('click', function () {
            if (searchClientTextInput) searchClientTextInput.value = '';
            if (searchClientDateInput) searchClientDateInput.value = '';
            currentDateFilter = null;
            btnClearDateFilter.style.display = 'none';
            filterClientsTable('', null);
        });
    }
}

// ==========================================
// DASHBOARD NAVIGATION
// ==========================================

const modalExport = document.getElementById('exportModal');
const btnOpenExport = document.getElementById('btnOpenExportModal');
const closeBtnExport = document.querySelector('.export-close');
const btnGeneratePDF = document.getElementById('btnGeneratePDF');

// Open Modal
if(btnOpenExport) {
    btnOpenExport.addEventListener('click', () => {
        // Set default dates (First day of month to Today)
        const today = new Date();
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const todayStr = getLocalDateString(today);
        const firstDayStr = getLocalDateString(firstDay);
        
        document.getElementById('exportStartDate').value = firstDayStr;
        document.getElementById('exportEndDate').value = todayStr;
        
        modalExport.style.display = 'block';
    });
}

// Close Modal
if(closeBtnExport) {
    closeBtnExport.addEventListener('click', () => {
        modalExport.style.display = 'none';
    });
}

// Close outside click
window.addEventListener('click', (e) => {
    if (e.target == modalExport) {
        modalExport.style.display = 'none';
    }
});

// Generate PDF
if(btnGeneratePDF) {
    btnGeneratePDF.addEventListener('click', async () => {
        const startDateVal = document.getElementById('exportStartDate').value;
        const endDateVal = document.getElementById('exportEndDate').value;
        
        if(!startDateVal || !endDateVal) {
            await showCustomAlert('Por favor selecciona ambas fechas.', 'RANGO INVÁLIDO');
            return;
        }

        const startDate = new Date(startDateVal);
        const endDate = new Date(endDateVal);
        // Normalize time to compare only dates
        startDate.setHours(0,0,0,0);
        endDate.setHours(23,59,59,999);

        // Access jsPDF
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('l'); // Landscape orientation to fit all columns
        
        // Header
        doc.setFontSize(18);
        doc.text('Reporte de Clientes', 14, 20);
        
        doc.setFontSize(11);
        doc.text(`Desde: ${startDateVal}  Hasta: ${endDateVal}`, 14, 28);
        doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 34);

        // Collect Data from DB instead of DOM for accuracy
        let rowsData = [];
        let totalIncome = 0;

        try {
            const { data: reportPayments, error: rError } = await _supabase
                .from('ventas_pagos')
                .select(`
                    *,
                    ventas (
                        codigo_venta,
                        datos_compra,
                        monto_total,
                        adelanto,
                        saldo,
                        clientes (nombre, celular)
                    )
                `)
                .gte('fecha', startDateVal)
                .lte('fecha', endDateVal)
                .order('fecha', { ascending: true });

            if (rError) throw rError;

            if (reportPayments && reportPayments.length > 0) {
                reportPayments.forEach(p => {
                    const v = p.ventas;
                    if (!v) return;

                    const dateParts = p.fecha.split('-');
                    const dateDisplay = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
                    
                    const amount = p.monto;
                    totalIncome += amount;

                    rowsData.push([
                        v.codigo_venta,
                        v.clientes?.nombre || 'N/A',
                        formatPurchaseDataForDisplay(v.datos_compra).replace(/<[^>]*>/g, '').trim(), // Strip HTML if any
                        v.clientes?.celular || '',
                        dateDisplay,
                        formatCurrency(v.monto_total.toString()),
                        formatCurrency(amount.toString()), // This payment
                        formatCurrency(v.saldo.toString()),
                        getStatusBadge(v.monto_total, v.adelanto).replace(/<[^>]*>/g, ''), // Strip HTML
                        p.metodo_pago
                    ]);
                });
            }
        } catch (dbErr) {
            console.error('Error fetching report data:', dbErr);
            await showCustomAlert('Error al generar reporte: ' + dbErr.message, 'ERROR');
            return;
        }

        if(rowsData.length === 0) {
            await showCustomAlert('No se encontraron registros en el rango de fechas seleccionado.', 'REPORTE VACÍO');
            return;
        }

        // Generate Table
        doc.autoTable({
            startY: 40,
            head: [['ID', 'Nombre', 'Detalle', 'Celular', 'Fecha', 'Total', 'A Cuenta', 'Saldo', 'Estado', 'Modalidad']],
            body: rowsData,
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185] },
            styles: { fontSize: 7, cellPadding: 2 }, // Smaller font to fit 10 cols
            columnStyles: {
                 2: { cellWidth: 35 }, // Detalle
                 1: { cellWidth: 30 }, // Nombre
            }
        });

        // Add Footer with Totals
        const finalY = doc.lastAutoTable.finalY || 40;
        doc.setFontSize(10);
        doc.text(`Total Valor Transacciones: S/. ${totalIncome.toFixed(2)}`, 14, finalY + 10);

        // Save
        doc.save(`Reporte_Clientes_${startDateVal}_${endDateVal}.pdf`);
        
        modalExport.style.display = 'none';
    });
}

// ==========================================
// Expenses (Egresos) Logic
// ==========================================
const modalExpense = document.getElementById('addExpenseModal');
const btnAddExpense = document.getElementById('btnAddExpense');
const closeBtnExpense = document.querySelector('.expense-close');
const addFormExpense = document.getElementById('addExpenseForm');
const tableBodyExpenses = document.querySelector('#expensesTable tbody');
initializeTablePagination([tableBody, tableBodyMonturas, tableBodyClients, tableBodyExpenses]);
const searchExpenseInput = document.getElementById('searchExpenseInput');
const searchExpenseDateInput = document.getElementById('searchExpenseDateInput');
const btnClearExpenseDateFilter = document.getElementById('btnClearExpenseDateFilter');
let isEditingExpense = false;
let currentEditRowExpense = null;

async function generateExpenseCode() {
    const { data, error } = await _supabase.rpc('generar_codigo_egreso');
    if (error) throw error;
    if (typeof data !== 'string' || !/^E-\d+$/.test(data)) {
        throw new Error('Supabase devolvió un código de egreso inválido.');
    }
    return data;
}

async function insertExpenseWithUniqueCode(expense, reservedCode = null) {
    let codigo = reservedCode || await generateExpenseCode();
    let lastCodeConflict;
    for (let attempt = 0; attempt < 5; attempt++) {
        const { data, error } = await _supabase
            .from('egresos')
            .insert([{ ...expense, codigo }])
            .select();

        if (!error) return { data, error };

        const isCodeConflict = error.code === '23505'
            && `${error.message || ''} ${error.details || ''}`.includes('egresos_codigo_key');
        if (!isCodeConflict) throw error;
        lastCodeConflict = error;
        codigo = await generateExpenseCode();
    }

    throw lastCodeConflict;
}

// Open Modal Expense
if(btnAddExpense) {
    btnAddExpense.addEventListener('click', async () => {
        isEditingExpense = false;
        currentEditRowExpense = null;
        addFormExpense.reset();
        document.getElementById('expenseModalTitle').innerText = 'Agregar Nuevo Egreso';
        
        try {
            document.getElementById('e_id').value = await generateExpenseCode();
            document.getElementById('e_date').value = getLocalDateString();
            
            modalExpense.style.display = 'block';
            
            const descInput = document.getElementById('e_description');
            if(descInput) {
                descInput.required = false;
                descInput.placeholder = '';
            }
        } catch (error) {
            console.error('Error generating expense code:', error);
            await showCustomAlert('No se pudo generar el código del egreso: ' + error.message, 'ERROR');
        }
    });
}

// category change listener
const eCategory = document.getElementById('e_category');
const eDescription = document.getElementById('e_description');
if(eCategory && eDescription) {
    eCategory.addEventListener('change', () => {
        // Reset amount label in case it was changed by editExpense (unit price mode)
        const amountLabel = document.querySelector('label[for="e_amount"]') || document.querySelector('#addExpenseForm .form-group:last-child label');
        if (amountLabel) amountLabel.innerText = "Monto";

        if(eCategory.value === 'Otros') {
            eDescription.required = true;
            eDescription.placeholder = 'Por favor especifique...';
        } else {
            eDescription.required = false;
            eDescription.placeholder = '';
        }
    });
}

// Close Modal Expense
if(closeBtnExpense) {
    closeBtnExpense.addEventListener('click', () => {
        modalExpense.style.display = 'none';
    });
}

// Close outside click
window.addEventListener('click', (e) => {
    if (e.target == modalExpense) {
        modalExpense.style.display = 'none';
    }
});

// Helper to extract base name and count from "Consulta Doctor(X)"
function parseDoctorCategory(categoryText) {
    if (typeof categoryText !== 'string') return null;
    const match = categoryText.match(/^(Consulta [^(]+)(?:\((\d+)\))?$/);
    if (match) {
        return {
            baseName: match[1].trim(),
            count: match[2] ? parseInt(match[2]) : 1
        };
    }
    return null;
}

// Add/Edit Expense
if(addFormExpense) {
    addFormExpense.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id_egreso = document.getElementById('e_id').value;
        const dateRaw = document.getElementById('e_date').value;
        const category = document.getElementById('e_category').value;
        const method = document.getElementById('e_payment_method').value;
        const description = document.getElementById('e_description').value;
        const amountRaw = document.getElementById('e_amount').value;
        let amount = Number(amountRaw);
        if (!amountRaw || !Number.isFinite(amount) || amount < 0) {
            await showCustomAlert('El monto del egreso debe ser válido e igual o mayor que cero.', 'REVISAR DATOS');
            return;
        }

        let finalCategory = category;

        // --- AUTOMATIC MULTIPLICATION LOGIC ---
        if (isEditingExpense && currentEditRowExpense) {
            const rawCatInput = currentEditRowExpense.querySelector('.raw-category');
            const rawCategory = rawCatInput ? rawCatInput.value : '';
            const parsed = parseDoctorCategory(rawCategory);
            
            // If it's a grouped consultation and it matches the current category selection
            if (parsed && parsed.baseName === category) {
                finalCategory = rawCategory; // Preserve "Consulta Pool (5)"
                amount = amount * parsed.count;
            }
        }
        // ---------------------------------------

        try {
            if (isEditingExpense && currentEditRowExpense) {
                const id = currentEditRowExpense.getAttribute('data-id');
                const { error } = await _supabase
                    .from('egresos')
                    .update({
                        codigo: id_egreso,
                        fecha: dateRaw,
                        categoria: finalCategory,
                        descripcion: description,
                        monto: amount,
                        metodo_pago: method
                    })
                    .eq('id', id);
                if (error) throw error;
            } else {
                await insertExpenseWithUniqueCode({
                    fecha: dateRaw,
                    categoria: finalCategory,
                    descripcion: description,
                    monto: amount,
                    metodo_pago: method
                }, id_egreso);
            }
            
            isEditingExpense = false;
            currentEditRowExpense = null;
            document.getElementById('expenseModalTitle').innerText = 'Agregar Nuevo Egreso';
            fetchExpenses();
            modalExpense.style.display = 'none';
            addFormExpense.reset();
            updateFinancialDashboards();
        } catch (error) {
            console.error('Error saving expense:', error);
            await showCustomAlert('Error al guardar egreso', 'ERROR DE GUARDADO');
        }
    });
}

// Fetch Expenses
async function fetchExpenses() {
    try {
        const pageSize = 1000;
        const data = [];
        for (let from = 0; ; from += pageSize) {
            const { data: page, error } = await _supabase
                .from('egresos')
                .select('*')
                .order('created_at', { ascending: false })
                .order('codigo', { ascending: false })
                .range(from, from + pageSize - 1);

            if (error) throw error;
            if (page) data.push(...page);
            if (!page || page.length < pageSize) break;
        }

        if (tableBodyExpenses) {
            tableBodyExpenses.innerHTML = '';
            data.forEach(eg => {
                const dateParts = eg.fecha.split('-');
                const dateDisplay = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
                const newRow = document.createElement('tr');
                const parsed = parseDoctorCategory(eg.categoria);
                const count = parsed ? parsed.count : 0;
                const unitPrice = (count > 0) ? (eg.monto / count) : eg.monto;

                newRow.setAttribute('data-id', eg.id);
                newRow.setAttribute('data-count', count);
                newRow.setAttribute('data-unit-price', unitPrice);
                newRow.dataset.rawDate = eg.fecha || '';

                const amountDisplay = (eg.metodo_pago === 'Yape') ? `${formatCurrency(eg.monto.toString())} (Yape)` : formatCurrency(eg.monto.toString());

                newRow.innerHTML = `
                    <td>${eg.codigo}</td>
                    <td>${dateDisplay}</td>
                    <td>${eg.categoria}</td>
                    <td>${eg.descripcion}</td>
                    <td>${amountDisplay}</td>
                    <td class="actions-cell">
                        <div class="actions-wrapper">
                            <button class="icon-btn edit-btn" onclick="editExpense('${eg.id}')"><i class='bx bxs-edit-alt'></i></button>
                            <button class="icon-btn delete-btn" onclick="deleteExpense('${eg.id}')"><i class='bx bxs-trash'></i></button>
                        </div>
                        <!-- Hidden data for summary modals -->
                        <input type="hidden" class="raw-date" value="${eg.fecha}">
                        <input type="hidden" class="raw-amount" value="${eg.monto}">
                        <input type="hidden" class="raw-category" value="${eg.categoria}">
                        <input type="hidden" class="raw-method" value="${eg.metodo_pago || 'Efectivo'}">
                    </td>
                `;
                newRow.dataset.searchText = [
                    eg.codigo,
                    dateDisplay,
                    eg.categoria,
                    eg.descripcion
                ].join(' ').toLowerCase();
                tableBodyExpenses.appendChild(newRow);
            });
            applyExpenseFilters();
            updateFinancialDashboards();
        }
    } catch (error) {
        console.error('Error fetching expenses:', error);
    }
}

// Global delete for expenses
window.deleteExpense = async function(id) {
    if (await showCustomConfirm('¿Eliminar este egreso?', { title: 'ELIMINAR EGRESO', confirmText: 'Eliminar', isDanger: true })) {
        const { error } = await _supabase.from('egresos').delete().eq('id', id);
        if (error) await showCustomAlert('Error al eliminar');
        else {
            fetchExpenses();
            updateFinancialDashboards();
        }
    }
}

// Edit Expense Helper
window.editExpense = async function(id) {
    try {
        const { data: eg, error } = await _supabase.from('egresos').select('*').eq('id', id).single();
        if (error) throw error;

        isEditingExpense = true;
        currentEditRowExpense = document.querySelector(`tr[data-id="${id}"]`);
        
        document.getElementById('e_id').value = eg.codigo;
        document.getElementById('e_date').value = eg.fecha;
        
        const parsed = parseDoctorCategory(eg.categoria);
        if (parsed) {
            document.getElementById('e_category').value = parsed.baseName;
            const unitPrice = eg.monto / parsed.count;
            document.getElementById('e_amount').value = unitPrice.toFixed(2);
            
            // Show count info to user
            const amountLabel = document.querySelector('label[for="e_amount"]') || document.querySelector('#addExpenseForm .form-group:last-child label');
            if (amountLabel) amountLabel.innerHTML = `Monto (Unitario) - <span style="color:var(--blue-card)">${parsed.count} consultas detectadas</span>`;
        } else {
            document.getElementById('e_category').value = eg.categoria;
            document.getElementById('e_amount').value = eg.monto;
            const amountLabel = document.querySelector('label[for="e_amount"]') || document.querySelector('#addExpenseForm .form-group:last-child label');
            if (amountLabel) amountLabel.innerText = "Monto";
        }
        
        document.getElementById('e_description').value = eg.descripcion;
        document.getElementById('e_payment_method').value = eg.metodo_pago || 'Efectivo';
        
        document.getElementById('expenseModalTitle').innerText = 'Editar Egreso';
        modalExpense.style.display = 'block';
    } catch (error) {
        console.error('Error fetching expense for edit:', error);
    }
}

// Reusable function to create/update an expense row
function createNewExpenseRow(id, dateRaw, category, description, amount, isEdit = false, editRow = null, linkedClientId = null, unitPrice = null) {
    // Format date to dd/mm/yyyy
    const dateParts = dateRaw.split('-');
    const dateDisplay = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;

    // Format amount
    const amountFormatted = formatCurrency(amount.toString());
    
    if (isEdit && editRow) {
        // Update existing row
        editRow.innerHTML = `
            <td>${id}</td>
            <td>${dateDisplay}</td>
            <td>${category}</td>
            <td>${description}</td>
            <td>${amountFormatted}</td>
            <td class="actions-cell">
                <div class="actions-wrapper">
                    <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                    <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                </div>
                <!-- Hidden data -->
                <input type="hidden" class="raw-date" value="${dateRaw}">
                <input type="hidden" class="raw-amount" value="${amount}">
                <input type="hidden" class="raw-linked-client-id" value="${linkedClientId || ''}">
            </td>
        `;
        if (unitPrice !== null) {
            editRow.setAttribute('data-unit-price', unitPrice.toString());
        }
    } else {
        // Create Row
        const newRow = document.createElement('tr');
        if (unitPrice !== null) {
            newRow.setAttribute('data-unit-price', unitPrice.toString());
        }
        newRow.innerHTML = `
            <td>${id}</td>
            <td>${dateDisplay}</td>
            <td>${category}</td>
            <td>${description}</td>
            <td>${amountFormatted}</td>
            <td class="actions-cell">
                <div class="actions-wrapper">
                    <button class="icon-btn edit-btn"><i class='bx bxs-edit-alt'></i></button>
                    <button class="icon-btn delete-btn"><i class='bx bxs-trash'></i></button>
                </div>
                <!-- Hidden data -->
                <input type="hidden" class="raw-date" value="${dateRaw}">
                <input type="hidden" class="raw-amount" value="${amount}">
                <input type="hidden" class="raw-linked-client-id" value="${linkedClientId || ''}">
            </td>
        `;
        if(tableBodyExpenses) tableBodyExpenses.appendChild(newRow);
    }
}

// Search Logic
let expenseSearchTimer = null;
let hasExpenseFiltersApplied = false;

function applyExpenseFilters() {
    if (!tableBodyExpenses) return;

    const textFilter = searchExpenseInput ? searchExpenseInput.value.trim().toLowerCase() : '';
    const dateFilter = searchExpenseDateInput ? searchExpenseDateInput.value : '';
    const hasFilters = Boolean(textFilter || dateFilter);

    if (btnClearExpenseDateFilter) {
        btnClearExpenseDateFilter.style.display = dateFilter ? 'inline-flex' : 'none';
    }

    if (!hasFilters && !hasExpenseFiltersApplied) return;
    hasExpenseFiltersApplied = hasFilters;

    filterTableRowsInBatches(tableBodyExpenses, row => {
        let text = row.dataset.searchText;
        if (!text) {
            const cells = row.getElementsByTagName('td');
            text = Array.from(cells)
                .slice(0, 4)
                .map(cell => cell.innerText.toLowerCase())
                .join(' ');
            row.dataset.searchText = text;
        }

        const rowDate = row.dataset.rawDate || row.querySelector('.raw-date')?.value || '';
        return text.includes(textFilter) && (!dateFilter || rowDate === dateFilter);
    });
}

if (searchExpenseInput && tableBodyExpenses) {
    searchExpenseInput.addEventListener('input', function() {
        clearTimeout(expenseSearchTimer);
        expenseSearchTimer = setTimeout(applyExpenseFilters, 300);
    });
}

if (searchExpenseDateInput) {
    searchExpenseDateInput.addEventListener('change', applyExpenseFilters);
}

if (btnClearExpenseDateFilter) {
    btnClearExpenseDateFilter.addEventListener('click', () => {
        if (searchExpenseDateInput) searchExpenseDateInput.value = '';
        applyExpenseFilters();
    });
}

// ==========================================
// Tax Tracking (SUNAT) Logic
// ==========================================
let sunatGoal = 500;

function updateTaxSummary() {
    if (!tableBodyExpenses) return;
    
    let totalPaidSunat = 0;
    const rows = tableBodyExpenses.querySelectorAll('tr');
    
    rows.forEach(row => {
        const cells = row.getElementsByTagName('td');
        // Column Index 2 is Category. Ensure it matches "SUNAT"
        if (cells.length > 2 && cells[2].innerText.trim().toUpperCase() === 'SUNAT') {
            // Get raw amount from hidden field
            const rawAmountField = row.querySelector('.raw-amount');
            if (rawAmountField) {
                totalPaidSunat += parseFloat(rawAmountField.value) || 0;
            }
        }
    });

    const totalPendingSunat = Math.max(0, sunatGoal - totalPaidSunat);
    
    // Update UI
    const goalEl = document.getElementById('tax-goal');
    const paidEl = document.getElementById('tax-paid');
    const pendingEl = document.getElementById('tax-pending');
    
    if (goalEl) goalEl.innerText = formatCurrency(sunatGoal.toString());
    if (paidEl) paidEl.innerText = formatCurrency(totalPaidSunat.toString());
    if (pendingEl) pendingEl.innerText = formatCurrency(totalPendingSunat.toString());
}
const btnEditTaxGoal = document.getElementById('btnEditTaxGoal');
if (btnEditTaxGoal) {
    btnEditTaxGoal.addEventListener('click', async () => {
        const newGoal = prompt('Ingrese el monto de la meta/deuda mensual de SUNAT:', sunatGoal);
        if (newGoal !== null) {
            const parsedGoal = parseFloat(newGoal);
            if (!isNaN(parsedGoal) && parsedGoal >= 0) {
                sunatGoal = parsedGoal;
                updateTaxSummary();
            } else {
                await showCustomAlert('Por favor, ingrese un monto válido.', 'DEUDA SUNAT');
            }
        }
    });
}

// Observe tableBodyExpenses for changes to auto-update summary
if (tableBodyExpenses) {
    const expenseObserver = new MutationObserver(() => {
        updateTaxSummary();
    });
    expenseObserver.observe(tableBodyExpenses, { childList: true, subtree: true });
}

// Initial call
document.addEventListener('DOMContentLoaded', () => {
    updateTaxSummary();
    setupSummaryModal();
    setupWeeklySummaryModal();
});

// ==========================================
// Export Expenses to PDF Logic
// ==========================================
const btnOpenExportExpenses = document.getElementById('btnOpenExportExpenses');
const modalExportExpenses = document.getElementById('exportExpensesModal');
const closeBtnExpExport = document.querySelector('.export-expenses-close');
const btnGenerateExpPDF = document.getElementById('btnGenerateExpPDF');

if (btnOpenExportExpenses) {
    btnOpenExportExpenses.addEventListener('click', () => {
        // Clear inputs and open
        document.getElementById('exportExpStartDate').value = '';
        document.getElementById('exportExpEndDate').value = '';
        modalExportExpenses.style.display = 'block';
    });
}

if (closeBtnExpExport) {
    closeBtnExpExport.addEventListener('click', () => {
        modalExportExpenses.style.display = 'none';
    });
}

if (btnGenerateExpPDF) {
    btnGenerateExpPDF.addEventListener('click', async () => {
        const startDateVal = document.getElementById('exportExpStartDate').value;
        const endDateVal = document.getElementById('exportExpEndDate').value;

        if (!startDateVal || !endDateVal) {
            await showCustomAlert('Por favor, selecciona un rango de fechas completo.', 'RANGO INVÁLIDO');
            return;
        }

        const startDate = new Date(startDateVal);
        const endDate = new Date(endDateVal);
        endDate.setHours(23, 59, 59, 999);

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Title and Header
        doc.setFontSize(18);
        doc.text('REPORTE DE EGRESOS - ÓPTICA ROMA', 14, 20);
        doc.setFontSize(11);
        doc.text(`Periodo: ${startDateVal} al ${endDateVal}`, 14, 30);
        doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString()}`, 14, 35);

        const rowsData = [];
        let totalExpenses = 0;

        const rows = tableBodyExpenses.querySelectorAll('tr');
        rows.forEach(row => {
            const cells = row.getElementsByTagName('td');
            if (cells.length > 4) {
                const dateText = cells[1].innerText; // dd/mm/yyyy
                const [day, month, year] = dateText.split('/');
                const rowDate = new Date(`${year}-${month}-${day}`);

                if (rowDate >= startDate && rowDate <= endDate) {
                    const id = cells[0].innerText;
                    const category = cells[2].innerText;
                    const description = cells[3].innerText;
                    const amount = cells[4].innerText;
                    
                    rowsData.push([id, dateText, category, description, amount]);
                    totalExpenses += parseFloat(amount.replace('S/. ', '').replace(',', '')) || 0;
                }
            }
        });

        if (rowsData.length === 0) {
            await showCustomAlert('No se encontraron registros en el rango de fechas seleccionado.', 'REPORTE VACÍO');
            return;
        }

        // Generate Table
        doc.autoTable({
            startY: 40,
            head: [['ID', 'Fecha', 'Categoría', 'Descripción', 'Monto']],
            body: rowsData,
            theme: 'grid',
            headStyles: { fillColor: [231, 76, 60] }, // Red for Expenses
            styles: { fontSize: 9 }
        });

        // Add Footer with Total
        const finalY = doc.lastAutoTable.finalY || 40;
        doc.setFontSize(11);
        doc.setFont(undefined, 'bold');
        doc.text(`TOTAL EGRESOS: ${formatCurrency(totalExpenses.toString())}`, 14, finalY + 10);

        // Save
        doc.save(`Reporte_Egresos_${startDateVal}_${endDateVal}.pdf`);
        modalExportExpenses.style.display = 'none';
    });
}

// ==========================================
// FINANCIAL DASHBOARD & SUMMARIES LOGIC
// ==========================================
const NEGOSY_GOAL = 50;
const SISTEMA_ROMA_GOAL = 80; // S/.80 every 10 clients/sales

async function updateFinancialDashboards() {
    try {
        const today = new Date();
        const todayStr = getLocalDateString(today); // Usar la función helper existente
        
        // Start of week (Monday)
        const day = today.getDay();
        const diff = today.getDate() - (day === 0 ? 6 : day - 1); // Monday
        const monday = new Date(today);
        monday.setDate(diff);
        const mondayStr = getLocalDateString(monday);

        // 1. Fetch Income (Payments)
        const { data: paymentsToday } = await _supabase.from('ventas_pagos').select('monto').eq('fecha', todayStr);
        const { data: paymentsWeek } = await _supabase.from('ventas_pagos').select('monto').gte('fecha', mondayStr);

        const salesToday = paymentsToday ? paymentsToday.reduce((sum, p) => sum + p.monto, 0) : 0;
        const salesWeek = paymentsWeek ? paymentsWeek.reduce((sum, p) => sum + p.monto, 0) : 0;

        // 2. Fetch Expenses for Today
        const { data: expensesDataToday } = await _supabase.from('egresos').select('monto').eq('fecha', todayStr);
        const expensesToday = expensesDataToday ? expensesDataToday.reduce((sum, e) => sum + e.monto, 0) : 0;

        const netSalesToday = salesToday - expensesToday;

        // 3. Update UI Elements
        const todayEl = document.getElementById('sales-today');
        const weekEl = document.getElementById('sales-week');
        const dashVentasHoy = document.getElementById('dash-ventas-hoy');
        const dashVentasSemana = document.getElementById('dash-ventas-semana');
        const clientSalesVal = document.getElementById('client-sales-today');
        const bannerToday = document.querySelector('.info-card.blue h3');

        if (todayEl) todayEl.innerText = formatCurrency(salesToday.toString());
        if (weekEl) weekEl.innerText = formatCurrency(salesWeek.toString());
        if (dashVentasHoy) dashVentasHoy.innerText = formatCurrency(netSalesToday.toString());
        if (dashVentasSemana) dashVentasSemana.innerText = formatCurrency(salesWeek.toString());
        if (clientSalesVal) clientSalesVal.innerText = formatCurrency(salesToday.toString());
        if (bannerToday) bannerToday.innerText = formatCurrency(salesToday.toString());

        // Update summaries
        if (typeof updateTaxSummary === 'function') updateTaxSummary();
        if (typeof updateGastosPendientes === 'function') updateGastosPendientes();

    } catch (error) {
        console.error('Error updating dashboards:', error);
    }
}

// Observers for real-time updates
if (tableBodyClients) {
    const clientObserver = new MutationObserver(updateFinancialDashboards);
    clientObserver.observe(tableBodyClients, { childList: true, subtree: true });
}

if (tableBodyExpenses) {
    const expensesObserver = new MutationObserver(updateFinancialDashboards);
    expensesObserver.observe(tableBodyExpenses, { childList: true, subtree: true });
}

function updateGastosPendientes() {
    if (!tableBodyExpenses) return;
    
    let totalSunatPaid = 0;
    let totalNegosyPaid = 0;

    const rows = tableBodyExpenses.querySelectorAll('tr');
    
    rows.forEach(row => {
        const cells = row.getElementsByTagName('td');
        if (cells.length > 2) {
            const category = cells[2].innerText.trim().toUpperCase();
            const rawAmountField = row.querySelector('.raw-amount');
            const amount = rawAmountField ? (parseFloat(rawAmountField.value) || 0) : 0;

            if (category === 'SUNAT') {
                totalSunatPaid += amount;
            } else if (category === 'NEGOSY') {
                totalNegosyPaid += amount;
            }
        }
    });

    // Calculate pending based on goals
    const pendingSunat = Math.max(0, sunatGoal - totalSunatPaid);
    const pendingNegosy = Math.max(0, NEGOSY_GOAL - totalNegosyPaid);

    const totalPending = pendingSunat + pendingNegosy;

    // Update Dashboard UI
    const dashGastosPend = document.getElementById('dash-gastos-pend');
    const dashPendSunat = document.getElementById('dash-pend-sunat');
    const dashPendNegosy = document.getElementById('dash-pend-negosy');

    if (dashGastosPend) dashGastosPend.innerText = formatCurrency(totalPending.toString());
    if (dashPendSunat) dashPendSunat.innerText = formatCurrency(pendingSunat.toString());
    if (dashPendNegosy) dashPendNegosy.innerText = formatCurrency(pendingNegosy.toString());
}

// setupDoctorSettlement(); 

// ==========================================
// DAILY SUMMARY MODAL LOGIC
// ==========================================
function setupSummaryModal() {
    const cardVentasHoy = document.getElementById('card-ventas-hoy');
    const modalSummary = document.getElementById('daySummaryModal');
    const closeBtnSummary = document.querySelector('.summary-close');

    if (cardVentasHoy && modalSummary) {
        cardVentasHoy.addEventListener('click', () => {
            showDaySummary();
            modalSummary.style.display = 'block';
        });
    }

    const btnDownloadDayPDF = document.getElementById('btnDownloadDayPDF');
    if (btnDownloadDayPDF) {
        btnDownloadDayPDF.addEventListener('click', () => {
            exportDaySummaryToPDF();
        });
    }

    if (closeBtnSummary) {
        closeBtnSummary.addEventListener('click', () => {
            modalSummary.style.display = 'none';
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target == modalSummary) {
            modalSummary.style.display = 'none';
        }
    });
}

function showDaySummary() {
    const today = new Date();
    today.setHours(0,0,0,0);
    const dateStr = getLocalDateString(); // yyyy-mm-dd
    
    const config = {
        dateDisplayId: 'summaryModalDate',
        salesTbodyId: '#summarySalesTable tbody',
        expensesTbodyId: '#summaryExpensesTable tbody',
        totalInId: 'sum-total-in',
        totalOutId: 'sum-total-out',
        balanceId: 'sum-balance',
        totalVisaId: 'sum-total-visa',
        totalYapeId: 'sum-total-yape',
        totalCashId: 'sum-total-efectivo'
    };

    populateSummaryData(today, dateStr, config);
}

async function populateSummaryData(dateObj, dateStr, config) {
    const dateDisplay = dateObj.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById(config.dateDisplayId).innerText = dateDisplay.charAt(0).toUpperCase() + dateDisplay.slice(1);

    const salesTbody = document.querySelector(config.salesTbodyId);
    const expensesTbody = document.querySelector(config.expensesTbodyId);
    salesTbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 20px;">Cargando ingresos...</td></tr>';
    expensesTbody.innerHTML = '<tr><td colspan="2" style="text-align:center; padding: 20px;">Cargando egresos...</td></tr>';

    let totalIn = 0;
    let totalOut = 0;
    let totalVisa = 0;
    let totalYape = 0;
    let totalCash = 0;

    try {
        // 1. Process Payments (Real income source)
        const { data: payments, error: pError } = await _supabase
            .from('ventas_pagos')
            .select(`
                *,
                ventas (
                    id,
                    codigo_venta,
                    datos_compra,
                    monto_total,
                    adelanto,
                    saldo,
                    metodo_pago,
                    es_garantia,
                    clientes (nombre),
                    ventas_pagos (id)
                )
            `)
            .eq('fecha', dateStr);

        if (pError) throw pError;

        // Warranty notes have no payment, so they are fetched apart to still list them (with a G).
        const { data: warrantyNotes, error: wError } = await _supabase
            .from('ventas')
            .select('id, codigo_venta, datos_compra, monto_total, adelanto, saldo, es_garantia, garantia_nota_origen, garantia_laboratorio, garantia_motivo, garantia_costo, clientes (nombre)')
            .eq('fecha', dateStr)
            .eq('es_garantia', true)
            .order('codigo_venta', { ascending: true });
        if (wError) throw wError;

        salesTbody.innerHTML = '';
        if (payments && payments.length > 0) {
            payments.forEach(p => {
                const amount = p.monto;
                const v = p.ventas;
                if (!v) return;

                const mParts = p.metodo_pago.split('|');
                mParts.forEach(part => {
                    const [mName, mAmount] = part.split(':');
                    const subAmount = mAmount ? parseFloat(mAmount) : amount;
                    const mLower = mName.toLowerCase();
                    if (mLower.includes('visa')) totalVisa += subAmount;
                    else if (mLower.includes('yape')) totalYape += subAmount;
                    else if (mLower.includes('efectivo')) totalCash += subAmount;
                });
                
                totalIn += amount;

                const tr = document.createElement('tr');
                
                const hasHistory = v.saldo > 0 || (v.ventas_pagos && v.ventas_pagos.length > 1);
                const historyIconHtml = hasHistory 
                    ? `<i class='bx bx-history' style="cursor:pointer; color:#3b82f6; font-size:1.1rem;" onclick="showPaymentHistory('${v.id}')" title="Ver Historial"></i>`
                    : '';

                tr.innerHTML = `
                    <td style="font-weight:600; color:#555; white-space: nowrap;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            ${v.codigo_venta}${getWarrantyBadge(v)}
                            ${historyIconHtml}
                        </div>
                    </td>
                    <td>
                        <div style="font-weight:700; color:#333; margin-bottom:4px;">${v.clientes?.nombre || 'N/A'}</div>
                        ${formatPurchaseDataForDisplay(v.datos_compra)}
                    </td>
                    <td style="text-align: right; color:#333; white-space: nowrap;">${formatCurrency(v.monto_total.toString())}</td>
                    <td style="text-align: right; font-weight:700; color:#27ae60; white-space: nowrap;">+ ${formatCurrency(amount.toString())}</td>
                    <td style="text-align: right; color:#333; white-space: nowrap;">${formatCurrency(v.saldo.toString())}</td>
                    <td style="white-space: nowrap;">${getStatusBadge(v.monto_total, v.adelanto)}</td>
                    <td style="white-space: nowrap;">${formatPaymentMethodBadge(p.metodo_pago)}</td>
                `;
                salesTbody.appendChild(tr);
            });
        }

        const listedSaleIds = new Set((payments || []).map(p => p.ventas?.id).filter(Boolean));
        (warrantyNotes || []).forEach(v => {
            if (listedSaleIds.has(v.id)) return;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="font-weight:600; color:#555; white-space: nowrap;">${v.codigo_venta}${getWarrantyBadge(v)}</td>
                <td>
                    <div style="font-weight:700; color:#333; margin-bottom:4px;">${v.clientes?.nombre || 'N/A'}</div>
                    ${formatPurchaseDataForDisplay(v.datos_compra)}${getWarrantyDetail(v)}
                </td>
                <td style="text-align: right; color:#333; white-space: nowrap;">${formatCurrency(String(v.monto_total || 0))}</td>
                <td style="text-align: right; color:#999; white-space: nowrap;">${formatCurrency('0')}</td>
                <td style="text-align: right; color:#333; white-space: nowrap;">${formatCurrency(String(v.saldo || 0))}</td>
                <td style="white-space: nowrap;"><span class="status-badge status-warranty">GARANTÍA</span></td>
                <td style="white-space: nowrap;">-</td>
            `;
            salesTbody.appendChild(tr);
        });

        // 2. Process Expenses
        const { data: expenses, error: eError } = await _supabase
            .from('egresos')
            .select('*')
            .eq('fecha', dateStr);
        
        if (eError) throw eError;

        expensesTbody.innerHTML = '';
        if (expenses && expenses.length > 0) {
            expenses.forEach(e => {
                const amount = e.monto;
                totalOut += amount;

                let displayLabel = (e.categoria === 'Otros') ? e.descripcion : e.categoria;
                // Warranty expenses show which note they belong to, e.g. "Garantía · Nota 4390 - Topsa - Mal biselado"
                if (e.categoria === 'Garantía' && e.descripcion) displayLabel = `Garantía · ${e.descripcion}`;
                const method = e.metodo_pago || 'Efectivo';

                if (method === 'Yape') totalYape -= amount;
                else totalCash -= amount;

                const tr = document.createElement('tr');
                tr.style.borderBottom = '1px solid #eee';
                tr.innerHTML = `
                    <td style="padding: 8px;">${displayLabel} ${method === 'Yape' ? '<span style="color:#777; font-size:0.8em;">(Yape)</span>' : ''}</td>
                    <td style="padding: 8px; text-align: right; color:#e74c3c;">- ${formatCurrency(amount.toString())}</td>
                `;
                expensesTbody.appendChild(tr);
            });
        }

        // Empty states
        if (salesTbody.innerHTML === '') salesTbody.innerHTML = `<tr><td colspan="7" style="padding: 20px; color: #999; text-align: center;">No hay ingresos este día</td></tr>`;
        if (expensesTbody.innerHTML === '') expensesTbody.innerHTML = `<tr><td colspan="2" style="padding: 20px; color: #999; text-align: center;">No hay egresos este día</td></tr>`;

        // 3. Update Footer
        if (config.totalVisaId) document.getElementById(config.totalVisaId).innerText = formatCurrency(totalVisa.toString());
        if (config.totalYapeId) document.getElementById(config.totalYapeId).innerText = formatCurrency(totalYape.toString());
        if (config.totalCashId) document.getElementById(config.totalCashId).innerText = formatCurrency(totalCash.toString());

        document.getElementById(config.totalInId).innerText = formatCurrency(totalIn.toString());
        document.getElementById(config.totalOutId).innerText = formatCurrency(totalOut.toString());
        const balance = totalIn - totalOut;
        const balanceEl = document.getElementById(config.balanceId);
        balanceEl.innerText = formatCurrency(balance.toString());
        balanceEl.style.color = balance >= 0 ? 'var(--green-card)' : 'var(--red-card)';

    } catch (err) {
        console.error('Error populating summary:', err);
        salesTbody.innerHTML = `<tr><td colspan="7" style="color:red; text-align:center;">Error al cargar datos</td></tr>`;
    }
}

// ==========================================
// WEEKLY SUMMARY MODAL LOGIC
// ==========================================
let currentWeeklyDate = new Date();

function setupWeeklySummaryModal() {
    const cardVentasSemana = document.getElementById('card-ventas-semana');
    const modalWeekly = document.getElementById('weeklySummaryModal');
    const closeBtnWeekly = document.querySelector('.weekly-close');
    const tabsContainer = document.getElementById('weeklyDayTabs');

    if (cardVentasSemana && modalWeekly) {
        cardVentasSemana.addEventListener('click', () => {
            generateWeeklyTabs();
            // Show today by default
            const today = new Date();
            today.setHours(0,0,0,0);
            selectWeeklyDay(today);
            modalWeekly.style.display = 'block';
        });
    }

    if (closeBtnWeekly) {
        closeBtnWeekly.addEventListener('click', () => {
            modalWeekly.style.display = 'none';
        });
    }

    const btnDownloadWeeklyPDF = document.getElementById('btnDownloadWeeklyPDF');
    if (btnDownloadWeeklyPDF) {
        btnDownloadWeeklyPDF.addEventListener('click', () => {
            exportSpecificDayToPDF(currentWeeklyDate);
        });
    }

    window.addEventListener('click', (e) => {
        if (e.target == modalWeekly) {
            modalWeekly.style.display = 'none';
        }
    });

    function generateWeeklyTabs() {
        tabsContainer.innerHTML = '';
        const today = new Date();
        today.setHours(0,0,0,0);

        // Generate tabs from past to today (6 days ago -> Today)
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            
            // Skip Sunday
            if (d.getDay() === 0) continue;

            const btn = document.createElement('button');
            const isToday = (i === 0);
            
            btn.className = 'tab-btn';
            if (isToday) {
                btn.classList.add('active');
                currentWeeklyDate = d;
                selectWeeklyDay(d);
            }
            
            const dayName = d.toLocaleDateString('es-ES', { weekday: 'short' });
            const dayNum = d.getDate();
            btn.innerHTML = `<b>${dayName.toUpperCase()}</b> ${dayNum}`;
            
            btn.addEventListener('click', () => {
                const allTabs = tabsContainer.querySelectorAll('.tab-btn');
                allTabs.forEach(t => t.classList.remove('active'));
                btn.classList.add('active');
                
                selectWeeklyDay(d);
            });
            
            tabsContainer.appendChild(btn);
        }
    }

    function selectWeeklyDay(dateObj) {
        currentWeeklyDate = new Date(dateObj);
        const y = dateObj.getFullYear();
        const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const day = dateObj.getDate().toString().padStart(2, '0');
        const dateStr = `${y}-${m}-${day}`;

        const config = {
            dateDisplayId: 'weeklyModalDateDisplay',
            salesTbodyId: '#weeklySalesTable tbody',
            expensesTbodyId: '#weeklyExpensesTable tbody',
            totalInId: 'weekly-sum-total-in',
            totalOutId: 'weekly-sum-total-out',
            balanceId: 'weekly-sum-balance',
            totalVisaId: 'weekly-sum-total-visa',
            totalYapeId: 'weekly-sum-total-yape',
            totalCashId: 'weekly-sum-total-efectivo'
        };

        populateSummaryData(dateObj, dateStr, config);
    }
}

function exportSpecificDayToPDF(dateObj, config) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Default to weekly if no config provided
    const cfg = config || {
        salesTbodyId: '#weeklySalesTable tbody',
        expensesTbodyId: '#weeklyExpensesTable tbody',
        totalInId: 'weekly-sum-total-in',
        totalOutId: 'weekly-sum-total-out',
        balanceId: 'weekly-sum-balance'
    };
    
    const y = dateObj.getFullYear();
    const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const d = dateObj.getDate().toString().padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    const dateDisplay = dateObj.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const formattedDate = dateDisplay.charAt(0).toUpperCase() + dateDisplay.slice(1);

    // Header
    doc.setFontSize(18);
    doc.setTextColor(40);
    doc.text('Resumen Financiero Diario', 14, 20);
    doc.setFontSize(12);
    doc.text(`Fecha: ${formattedDate}`, 14, 30);
    doc.text(`Generado: ${new Date().toLocaleString()}`, 14, 38);

    // Sales Table
    doc.setFontSize(14);
    doc.setTextColor(0, 128, 0); // Green
    doc.text('INGRESOS (VENTAS)', 14, 50);

    const salesRows = [];
    const salesTableRows = document.querySelectorAll(`${cfg.salesTbodyId} tr`);
    salesTableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 7) {
            // Keep the warranty mark readable in the PDF: "4390 (G)" instead of "4390G"
            const codeCell = cells[0].cloneNode(true);
            const warrantyBadge = codeCell.querySelector('.warranty-badge');
            if (warrantyBadge) warrantyBadge.remove();
            const codeText = codeCell.textContent.trim() + (warrantyBadge ? ' (G)' : '');
            salesRows.push([
                codeText,
                cells[1].innerText,
                cells[2].innerText,
                cells[3].innerText,
                cells[4].innerText,
                cells[5].innerText,
                cells[6].innerText
            ]);
        }
    });

    if (salesRows.length > 0 && !salesRows[0][0].includes('No hay')) {
        doc.autoTable({
            startY: 55,
            head: [['Cod', 'Vendido', 'M. Total', 'A Cuenta', 'Saldo', 'Estado', 'Mod']],
            body: salesRows,
            theme: 'striped',
            headStyles: { fillColor: [46, 204, 113] }
        });
    } else {
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text('No hay ingresos este día.', 14, 55);
    }

    // Expenses Table
    let currentY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : 70;
    doc.setFontSize(14);
    doc.setTextColor(231, 76, 60); // Red
    doc.text('EGRESOS (GASTOS)', 14, currentY);

    const expensesRows = [];
    const expensesTableRows = document.querySelectorAll(`${cfg.expensesTbodyId} tr`);
    expensesTableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 2) {
            expensesRows.push([
                cells[0].innerText,
                cells[1].innerText
            ]);
        }
    });

    if (expensesRows.length > 0 && !expensesRows[0][0].includes('No hay')) {
        doc.autoTable({
            startY: currentY + 5,
            head: [['Descripción', 'Monto']],
            body: expensesRows,
            theme: 'striped',
            headStyles: { fillColor: [231, 76, 60] }
        });
    } else {
        doc.setFontSize(10);
        doc.setTextColor(150);
        doc.text('No hay egresos este día.', 14, currentY + 5);
        doc.lastAutoTable = { finalY: currentY + 5 };
    }

    // Summary Footer
    currentY = doc.lastAutoTable.finalY + 20;
    
    // Draw box for balance
    doc.setDrawColor(200);
    doc.setFillColor(249, 249, 249);
    doc.rect(14, currentY, 182, 35, 'F');
    doc.rect(14, currentY, 182, 35, 'S');

    doc.setFontSize(12);
    doc.setTextColor(40);
    
    const totalIn = document.getElementById(cfg.totalInId).innerText;
    const totalOut = document.getElementById(cfg.totalOutId).innerText;
    const balance = document.getElementById(cfg.balanceId).innerText;

    doc.text(`Total Ingresos:`, 20, currentY + 12);
    doc.setTextColor(0, 128, 0);
    doc.text(totalIn, 100, currentY + 12, { align: 'right' });

    doc.setTextColor(40);
    doc.text(`Total Egresos:`, 20, currentY + 19);
    doc.setTextColor(231, 76, 60);
    doc.text(totalOut, 100, currentY + 19, { align: 'right' });

    doc.setDrawColor(220);
    doc.line(20, currentY + 23, 190, currentY + 23);

    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(40);
    doc.text(`Balance Neto:`, 20, currentY + 30);
    doc.text(balance, 100, currentY + 30, { align: 'right' });

    doc.save(`Resumen_Diario_${dateStr}.pdf`);
}

function exportDaySummaryToPDF() {
    const dailyConfig = {
        salesTbodyId: '#summarySalesTable tbody',
        expensesTbodyId: '#summaryExpensesTable tbody',
        totalInId: 'sum-total-in',
        totalOutId: 'sum-total-out',
        balanceId: 'sum-balance'
    };
    exportSpecificDayToPDF(new Date(), dailyConfig);
}

// ==========================================
// DASHBOARD HISTORICAL CONSULTA
// ==========================================
function setupDashboardHistory() {
    const historyDateInput = document.getElementById('dash-history-date');
    const btnHistoryGo = document.getElementById('btn-dash-history-go');
    const modalSummary = document.getElementById('daySummaryModal');

    if (historyDateInput) {
        // Set default to today
        const today = new Date();
        const y = today.getFullYear();
        const m = (today.getMonth() + 1).toString().padStart(2, '0');
        const d = today.getDate().toString().padStart(2, '0');
        historyDateInput.value = `${y}-${m}-${d}`;
    }

    if (btnHistoryGo && historyDateInput && modalSummary) {
        btnHistoryGo.addEventListener('click', () => {
            const selectedDateVal = historyDateInput.value;
            if (!selectedDateVal) {
                showCustomAlert('Por favor selecciona una fecha');
                return;
            }

            // Create date object from YYYY-MM-DD (local time)
            const parts = selectedDateVal.split('-');
            const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
            
            const config = {
                dateDisplayId: 'summaryModalDate',
                salesTbodyId: '#summarySalesTable tbody',
                expensesTbodyId: '#summaryExpensesTable tbody',
                totalInId: 'sum-total-in',
                totalOutId: 'sum-total-out',
                balanceId: 'sum-balance',
                totalVisaId: 'sum-total-visa',
                totalYapeId: 'sum-total-yape',
                totalCashId: 'sum-total-efectivo'
            };

            populateSummaryData(dateObj, selectedDateVal, config);
            modalSummary.style.display = 'block';
        });
    }
}


// ==========================================
// EXPORT LUNAS & MONTURAS PDF LOGIC
// ==========================================

function setupExportLunas() {
    const btnOpen = document.getElementById('btnOpenExportLunas');
    const modal = document.getElementById('exportLunasModal');
    const btnGenerate = document.getElementById('btnGenerateLunasPDF');
    const closeBtn = document.querySelector('.export-lunas-close');

    if (btnOpen && modal) {
        btnOpen.addEventListener('click', () => {
            document.getElementById('exportLunasStartDate').value = getLocalDateString();
            document.getElementById('exportLunasEndDate').value = getLocalDateString();
            modal.style.display = 'block';
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', () => modal.style.display = 'none');
        }

        if (btnGenerate) {
            btnGenerate.addEventListener('click', async () => {
                const start = document.getElementById('exportLunasStartDate').value;
                const end = document.getElementById('exportLunasEndDate').value;
                await generateLunasPDF(start, end);
                modal.style.display = 'none';
            });
        }
    }
}

function setupExportMonturas() {
    const btnOpen = document.getElementById('btnOpenExportMonturas');
    const modal = document.getElementById('exportMonturasModal');
    const btnGenerate = document.getElementById('btnGenerateMonturasPDF');
    const closeBtn = document.querySelector('.export-monturas-close');

    if (btnOpen && modal) {
        btnOpen.addEventListener('click', () => {
            document.getElementById('exportMonturasStartDate').value = getLocalDateString();
            document.getElementById('exportMonturasEndDate').value = getLocalDateString();
            modal.style.display = 'block';
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', () => modal.style.display = 'none');
        }

        if (btnGenerate) {
            btnGenerate.addEventListener('click', () => {
                const start = document.getElementById('exportMonturasStartDate').value;
                const end = document.getElementById('exportMonturasEndDate').value;
                generateMonturasPDF(start, end);
                modal.style.display = 'none';
            });
        }
    }
}

async function generateLunasPDF(startDate, endDate) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    start.setHours(0,0,0,0);
    end.setHours(23,59,59,999);

    doc.setFontSize(18);
    doc.text('Reporte de Lunas', 14, 20);
    doc.setFontSize(11);
    doc.text(`Rango: ${startDate} al ${endDate}`, 14, 28);

    const rows = [];
    const lunasTableRows = document.querySelectorAll('#lunasTable tbody tr');
    
    lunasTableRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length >= 7) {
            const rowDateRaw = cells[6].innerText;
            const rowDate = new Date(rowDateRaw);
            if (!isNaN(rowDate) && rowDate >= start && rowDate <= end) {
                rows.push([
                    cells[0].innerText,
                    cells[1].innerText,
                    cells[2].innerText,
                    cells[3].innerText,
                    cells[4].innerText,
                    cells[5].innerText,
                    rowDateRaw
                ]);
            }
        }
    });

    if (rows.length > 0) {
        doc.autoTable({
            startY: 35,
            head: [['Cod', 'Nombre', 'Lab', 'Medida', 'Costo', 'Venta', 'Fecha']],
            body: rows,
            theme: 'striped',
            headStyles: { fillColor: [41, 128, 185] }
        });
    } else {
        doc.text('No se encontraron registros en el rango seleccionado.', 14, 40);
    }

    doc.save(`Reporte_Lunas_${startDate}_${endDate}.pdf`);
}

async function generateMonturasPDF(startDate, endDate) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    start.setHours(0,0,0,0);
    end.setHours(23,59,59,999);

    doc.setFontSize(18);
    doc.text('Reporte de Ventas de Monturas', 14, 20);
    doc.setFontSize(11);
    doc.text(`Rango: ${startDate} al ${endDate}`, 14, 28);
    doc.text('Este reporte muestra las monturas vendidas según el historial de clientes.', 14, 34);

    const rows = [];
    const clientRows = document.querySelectorAll('#clientsTable tbody tr');
    
    clientRows.forEach(row => {
        const cells = row.querySelectorAll('td');
        const rawDateField = row.querySelector('.raw-date');
        const rawDataField = row.querySelector('.raw-data');
        
        if (rawDateField && rawDataField) {
            const rowDate = new Date(rawDateField.value);
            if (!isNaN(rowDate) && rowDate >= start && rowDate <= end) {
                const dataString = rawDataField.value;
                if (dataString && dataString !== 'Consulta') {
                    let monturaSold = '';
                    
                    if (dataString.includes('|')) {
                        const parts = dataString.split('|').map(p => p.trim());
                        monturaSold = parts[2] || '';
                    } else {
                        // Compatibility for old format
                        const parts = dataString.split(' , ').map(p => p.trim());
                        if (parts.length >= 3) {
                            monturaSold = parts[2];
                        } else if (parts.length === 1 && !parts[0].toLowerCase().includes('luna')) {
                            monturaSold = parts[0];
                        }
                    }

                    if (monturaSold) {
                        rows.push([
                            rawDateField.value,
                            cells[1].innerText, // Client Name
                            monturaSold,
                            cells[7].innerText  // Total Sales (Monto)
                        ]);
                    }
                }
            }
        }
    });

    if (rows.length > 0) {
        doc.autoTable({
            startY: 40,
            head: [['Fecha', 'Cliente', 'Modelo Montura', 'Monto Venta']],
            body: rows,
            theme: 'striped',
            headStyles: { fillColor: [231, 76, 60] }
        });
    } else {
        doc.text('No se encontraron ventas de monturas en el rango seleccionado.', 14, 45);
    }

    doc.save(`Reporte_Ventas_Monturas_${startDate}_${endDate}.pdf`);
}

// ==========================================

// Initial Check & UX Improvements
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    setupAutoSelectOnFocus();
    setupExportLunas();
    setupExportMonturas();
    // setupDoctorSettlement(); // REMOVED
    setupSummaryModal();
    setupWeeklySummaryModal();
    setupDashboardHistory();

    // Prevent mouse wheel from changing values in numeric inputs
    document.addEventListener('wheel', function (event) {
        if (document.activeElement.type === 'number') {
            event.preventDefault();
        }
    }, { passive: false });
});
