import { supabase, getCurrentUser } from './supabase.js';

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
  currentUser = await getCurrentUser();
  if (!currentUser) {
    window.location.href = './auth.html';
    return;
  }

  const urlParams = new URLSearchParams(window.location.search);
  const roomId = urlParams.get('id');

  if (!roomId) {
    window.location.href = './index.html';
    return;
  }

  try {
    const { data: room, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', roomId)
      .single();

    if (error) throw error;
    if (!room) throw new Error("Room not found");
    
    setupBookingUI(room);
  } catch (err) {
    alert("Error loading room: " + err.message);
    window.location.href = './index.html';
    return;
  }
});

function setupBookingUI(room) {
  document.getElementById('loading-container').style.display = 'none';
  document.getElementById('booking-container').style.display = 'block';

  const form = document.getElementById('booking-form');
  const checkinInput = document.getElementById('b-checkin');
  const checkoutInput = document.getElementById('b-checkout');
  const guestsInput = document.getElementById('b-guests');
  const guestsError = document.getElementById('b-guests-error');
  
  const durationSpan = document.getElementById('b-duration');
  const totalSpan = document.getElementById('b-total');
  const errorMsg = document.getElementById('b-error');
  const confirmBtn = document.getElementById('confirm-booking-btn');

  // Set hidden values
  document.getElementById('b-room-id').value = room.id;
  document.getElementById('b-room-price').value = room.price_per_night;
  document.getElementById('b-room-capacity').value = room.capacity;
  
  document.getElementById('b-guests').max = room.capacity;
  document.getElementById('b-guests').value = 1;

  // Render headers
  document.getElementById('booking-room-info').innerHTML = `
    <img src="${room.image_url}" alt="${room.name}" class="booking-modal-thumb" style="width: 160px; height: 100px;">
    <div>
      <h3 style="color: var(--white); margin-bottom: 8px;">${room.name}</h3>
      <div style="color: var(--gold); font-weight: 600; font-size: 1.25rem;">$${room.price_per_night} <span style="font-size: 1rem; color: var(--white-muted);">/ night</span></div>
      <div style="font-size: 0.875rem; color: var(--white-muted); margin-top: 4px;">Max ${room.capacity} Guests</div>
    </div>
  `;
  document.getElementById('b-pn-display').textContent = `$${room.price_per_night}`;

  // Set min dates
  const today = new Date().toISOString().split('T')[0];
  checkinInput.min = today;

  checkinInput.addEventListener('change', () => {
    if (checkinInput.value) {
      const nextDay = new Date(checkinInput.value);
      nextDay.setDate(nextDay.getDate() + 1);
      checkoutInput.min = nextDay.toISOString().split('T')[0];
      
      if (checkoutInput.value <= checkinInput.value) {
        checkoutInput.value = '';
      }
    }
    calculatePrice();
  });

  checkoutInput.addEventListener('change', calculatePrice);
  
  guestsInput.addEventListener('input', () => {
    const capacity = parseInt(room.capacity);
    if (parseInt(guestsInput.value) > capacity) {
      guestsError.style.display = 'block';
      confirmBtn.disabled = true;
    } else {
      guestsError.style.display = 'none';
      calculatePrice();
    }
  });

  function calculatePrice() {
    const cid = checkinInput.value;
    const cod = checkoutInput.value;
    const price = room.price_per_night;
    
    if (cid && cod && price && guestsError.style.display === 'none') {
      const start = new Date(cid);
      const end = new Date(cod);
      const diffTime = Math.abs(end - start);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays > 0) {
        if (diffDays > 30) {
          errorMsg.textContent = "Maximum booking duration is 30 nights.";
          confirmBtn.disabled = true;
          return;
        }

        errorMsg.textContent = "";
        durationSpan.textContent = `${diffDays} night${diffDays > 1 ? 's' : ''}`;
        const total = diffDays * price;
        totalSpan.textContent = `$${total.toFixed(2)}`;
        confirmBtn.disabled = false;
        confirmBtn.textContent = "Confirm Booking";
      } else {
        confirmBtn.disabled = true;
        confirmBtn.textContent = "Invalid Dates";
      }
    } else {
      durationSpan.textContent = "0 nights";
      totalSpan.textContent = "$0";
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Select Dates to Continue";
    }
  }

  // Handle form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const checkIn = checkinInput.value;
    const checkOut = checkoutInput.value;
    const guests = parseInt(guestsInput.value);
    const requests = document.getElementById('b-requests').value;
    const totalText = totalSpan.textContent.replace('$', '');
    const totalPrice = parseFloat(totalText);

    errorMsg.textContent = "";
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = '<span class="spinner"></span> Working...';

    try {
      // Strategy A: Frontend check for overlap
      const { data: conflicts, error: conflictErr } = await supabase
        .from('bookings')
        .select('id')
        .eq('room_id', room.id)
        .eq('status', 'confirmed')
        .lt('check_in', checkOut)
        .gt('check_out', checkIn);

      if (conflictErr) throw conflictErr;
      if (conflicts && conflicts.length > 0) {
        throw new Error("These dates are already booked. Please select different dates.");
      }

      // Strategy B: DB insert
      const { data: result, error: insertErr } = await supabase
        .from('bookings')
        .insert([{
          user_id: currentUser.id,
          room_id: room.id,
          check_in: checkIn,
          check_out: checkOut,
          guests: guests,
          total_price: totalPrice,
          special_requests: requests
        }])
        .select()
        .single();

      if (insertErr) {
        if (insertErr.code === '23P01') { 
          throw new Error("These dates are already booked.");
        }
        throw insertErr;
      }

      showConfirmation(result, room.name);
    } catch (err) {
      errorMsg.textContent = err.message;
      confirmBtn.disabled = false;
      confirmBtn.textContent = "Confirm Booking";
    }
  });
}

function showConfirmation(booking, roomName) {
  document.getElementById('booking-container').style.display = 'none';
  const confOverlay = document.getElementById('conf-overlay');
  
  const ref = booking.id.substring(0, 8).toUpperCase();
  
  document.getElementById('conf-details').innerHTML = `
    <div class="summary-row"><span>Reference:</span> <span style="color: var(--gold);">${ref}</span></div>
    <div class="summary-row"><span>Room:</span> <span>${roomName}</span></div>
    <div class="summary-row"><span>Check-in:</span> <span>${booking.check_in}</span></div>
    <div class="summary-row"><span>Check-out:</span> <span>${booking.check_out}</span></div>
    <div class="summary-row"><span>Guests:</span> <span>${booking.guests}</span></div>
    <div class="summary-total" style="padding-top: 8px; margin-top: 8px;">
      <span>Total Paid:</span> <span>$${booking.total_price}</span>
    </div>
  `;
  
  confOverlay.classList.add('active');
}
