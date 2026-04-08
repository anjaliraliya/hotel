import { supabase, getCurrentUser } from './supabase.js';

let currentUser = null;
let currentCancelId = null;

document.addEventListener('DOMContentLoaded', async () => {
  currentUser = await getCurrentUser();
  if (!currentUser) return;

  document.getElementById('logout-btn').addEventListener('click', async (e) => {
    e.preventDefault();
    await supabase.auth.signOut();
    window.location.href = './auth.html';
  });

  const cancelModal = document.getElementById('cancel-modal');
  document.getElementById('close-cancel-modal').addEventListener('click', () => {
    cancelModal.classList.remove('active');
    currentCancelId = null;
  });

  document.getElementById('confirm-cancel-btn').addEventListener('click', async (e) => {
    const btn = e.target;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';

    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', currentCancelId)
        .eq('user_id', currentUser.id);

      if (error) throw error;
      
      cancelModal.classList.remove('active');
      fetchBookings(); // refresh the list
    } catch (err) {
      alert("Failed to cancel booking: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Yes, Cancel';
    }
  });

  await fetchBookings();
});

async function fetchBookings() {
  const container = document.getElementById('bookings-container');
  
  try {
    const { data: bookings, error } = await supabase
      .from('bookings')
      .select('*, rooms(*)')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!bookings || bookings.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 60px 20px; background: var(--black-card); border-radius: var(--radius-lg); border: 1px dashed var(--black-border);">
          <h3 style="margin-bottom: 16px; color: var(--gold);">No bookings yet</h3>
          <p style="color: var(--white-muted); margin-bottom: 24px;">You haven't made any reservations.</p>
          <a href="./index.html" class="btn-primary">Explore Our Rooms</a>
        </div>
      `;
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    container.innerHTML = bookings.map(b => {
      let statusClass = `status-${b.status}`;
      let displayStatus = b.status;
      if (b.status === 'confirmed' && b.check_out < today) {
        statusClass = 'status-completed';
        displayStatus = 'completed';
      }

      const showCancel = b.status === 'confirmed' && b.check_in > today;

      return `
        <div class="booking-card">
          <img src="${b.rooms.image_url}" alt="${b.rooms.name}" class="booking-img">
          <div class="booking-content">
            <div class="booking-main">
              <h3 class="booking-title">${b.rooms.name}</h3>
              <div class="booking-dates">
                <span>${b.check_in}</span>
                <span style="color: var(--gold); margin: 0 4px;">→</span>
                <span>${b.check_out}</span>
              </div>
              <div style="margin-bottom: 16px;">
                <span class="status-badge ${statusClass}">${displayStatus}</span>
                <span style="font-size: 0.875rem; color: var(--white-muted); margin-left: 12px;">Ref: ${b.id.substring(0,8).toUpperCase()}</span>
              </div>
              <div style="font-size: 0.875rem; color: var(--white-muted);">
                Guests: ${b.guests}
              </div>
            </div>
            <div class="booking-actions">
              <div class="booking-price">$${b.total_price}</div>
              ${showCancel ? `<button class="cancel-btn" data-id="${b.id}">Cancel Booking</button>` : '<div></div>'}
            </div>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.cancel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCancelId = btn.dataset.id;
        document.getElementById('cancel-modal').classList.add('active');
      });
    });

  } catch (err) {
    container.innerHTML = `<p class="error-msg">Error loading bookings: ${err.message}</p>`;
  }
}
