import { supabase, getCurrentUser } from './supabase.js';

let allRooms = [];

document.addEventListener('DOMContentLoaded', async () => {
  const user = await getCurrentUser();
  if (user) {
    document.getElementById('user-email-display').textContent = user.email;
  }

  document.getElementById('logout-btn').addEventListener('click', async (e) => {
    e.preventDefault();
    await supabase.auth.signOut();
    window.location.href = './auth.html';
  });

  // Init filters
  const filterType = document.getElementById('filter-type');
  const filterPrice = document.getElementById('filter-price');
  const priceVal = document.getElementById('price-val');
  const filterGuests = document.getElementById('filter-guests');

  filterPrice.addEventListener('input', (e) => {
    priceVal.textContent = e.target.value;
  });

  const applyFilters = () => {
    const type = filterType.value;
    const maxPrice = parseInt(filterPrice.value);
    const minCap = parseInt(filterGuests.value);

    const filtered = allRooms.filter(r => {
      const matchType = type === 'All' || r.type === type;
      const matchPrice = r.price_per_night <= maxPrice;
      const matchCap = minCap === 0 || r.capacity >= minCap;
      return matchType && matchPrice && matchCap;
    });

    renderRooms(filtered);
  };

  [filterType, filterPrice, filterGuests].forEach(el => {
    el.addEventListener('change', applyFilters);
  });

  await fetchRooms();
});

async function fetchRooms() {
  const container = document.getElementById('rooms-container');
  // Render skeleton
  container.innerHTML = `
    ${Array(4).fill().map(() => `
      <div class="card">
        <div class="skeleton skeleton-img"></div>
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-text"></div>
        <div class="skeleton skeleton-btn"></div>
      </div>
    `).join('')}
  `;

  try {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .order('price_per_night', { ascending: true });

    if (error) throw error;
    allRooms = data;
    renderRooms(allRooms);
  } catch (err) {
    console.error('Error fetching rooms:', err);
    container.innerHTML = `<p class="error-msg" style="text-align: center; grid-column: 1/-1;">Error loading rooms. Please check your database connection.</p>`;
  }
}

function renderRooms(rooms) {
  const container = document.getElementById('rooms-container');
  
  if (rooms.length === 0) {
    container.innerHTML = `<p style="text-align: center; grid-column: 1/-1; color: var(--white-muted);">No rooms found matching your filters.</p>`;
    return;
  }

  container.innerHTML = rooms.map(room => `
    <div class="card" data-id="${room.id}">
      <img src="${room.image_url}" alt="${room.name}" class="room-card-image" loading="lazy">
      <div class="room-card-content">
        <span class="room-type-badge">${room.type}</span>
        <h3 class="room-title">${room.name}</h3>
        <div class="room-price">$${room.price_per_night} <span>/ night</span></div>
        <div class="room-amenities">
          ${room.amenities.slice(0, 3).map(a => `<span class="amenity-tag">${a}</span>`).join('')}
          ${room.amenities.length > 3 ? `<span class="amenity-tag">+${room.amenities.length - 3}</span>` : ''}
        </div>
        <div class="room-card-actions">
          <button class="btn-primary reserve-btn" data-room-id="${room.id}">Reserve Now</button>
        </div>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.reserve-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.location.href = `./booking.html?id=${btn.dataset.roomId}`;
    });
  });
}
