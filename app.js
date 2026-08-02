const STORAGE_KEY = 'gameLibraryGames';

const modal = document.getElementById('modal');
const openAddModalButton = document.getElementById('open-add-modal');
const closeModalButton = document.getElementById('close-modal');
const cancelButton = document.getElementById('cancel-button');
const gameForm = document.getElementById('game-form');
const modalTitle = document.getElementById('modal-title');
const libraryContainer = document.getElementById('library');
const searchInput = document.getElementById('search-input');
const filterStatus = document.getElementById('filter-status');
const filterPlatform = document.getElementById('filter-platform');
const titleInput = document.getElementById('game-title');
const platformInput = document.getElementById('game-platform');
const genreInput = document.getElementById('game-genre');
const ratingInput = document.getElementById('game-rating');
const fileInput = document.getElementById('game-file');
const attachmentInput = document.getElementById('game-attachment');
const statusInput = document.getElementById('game-status');
const imagePreview = document.getElementById('image-preview');

let games = [];
let editingId = null;

function loadGames() {
  const stored = localStorage.getItem(STORAGE_KEY);
  const parsedGames = stored ? JSON.parse(stored) : [];

  if (!parsedGames.length) {
    games = [
      {
        id: crypto.randomUUID(),
        title: 'Prism Launcher',
        platform: 'PC',
        genre: 'Launcher',
        rating: 8.5,
        coverImage: null,
        imageFileName: null,
        fileName: null,
        status: 'playing',
      },
    ];
    saveGames();
    return;
  }

  games = parsedGames;
}

function saveGames() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

function formatStatus(status) {
  if (status === 'completed') return 'Completed';
  if (status === 'playing') return 'Playing';
  return 'Pending';
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function renderImagePreview(imageDataUrl) {
  if (!imageDataUrl) {
    imagePreview.innerHTML = '<p class="preview-hint">No image selected yet.</p>';
    return;
  }

  imagePreview.innerHTML = `<img class="preview-image" src="${imageDataUrl}" alt="Selected game cover preview" />`;
}

function createGameCard(game) {
  const card = document.createElement('article');
  card.className = 'card';

  const coverMarkup = game.coverImage
    ? `<img class="card-cover" src="${game.coverImage}" alt="${game.title} cover" />`
    : '<div class="card-cover card-cover-placeholder">No image</div>';

  card.innerHTML = `
    ${coverMarkup}
    <div>
      <h3>${game.title}</h3>
      <div class="tag-row">
        <span class="tag">${game.platform}</span>
        <span class="tag">${game.genre || 'Genre'}</span>
      </div>
    </div>
    <div class="card-details">
      <p><strong>Status:</strong> ${formatStatus(game.status)}</p>
      <p><strong>Rating:</strong> ${game.rating ?? 'N/A'}</p>
      ${game.imageFileName ? `<p><strong>Image:</strong> ${game.imageFileName}</p>` : ''}
      ${game.fileName ? `<p><strong>File:</strong> ${game.fileName}</p>` : ''}
    </div>
    <div class="card-actions">
      <button class="secondary-btn download-btn" data-id="${game.id}">Download</button>
    </div>
  `;

  return card;
}

function renderLibrary() {
  const query = searchInput.value.trim().toLowerCase();
  const status = filterStatus.value;
  const platform = filterPlatform.value;

  const filtered = games.filter((game) => {
    const matchesQuery = [game.title, game.platform, game.genre]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));

    const matchesStatus = status === 'all' || game.status === status;
    const matchesPlatform = platform === 'all' || game.platform === platform;

    return matchesQuery && matchesStatus && matchesPlatform;
  });

  libraryContainer.innerHTML = '';

  if (!filtered.length) {
    libraryContainer.innerHTML = '<p>No games found. Add a game to get started.</p>';
    return;
  }

  filtered.forEach((game) => libraryContainer.appendChild(createGameCard(game)));
}

function openModal(editMode = false, game = null) {
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  if (editMode && game) {
    modalTitle.textContent = 'Edit Game';
    titleInput.value = game.title;
    platformInput.value = game.platform;
    genreInput.value = game.genre || '';
    ratingInput.value = game.rating ?? '';
    fileInput.value = '';
    statusInput.value = game.status;
    renderImagePreview(game.coverImage || '');
    editingId = game.id;
  } else {
    modalTitle.textContent = 'Add Game';
    gameForm.reset();
    renderImagePreview('');
    editingId = null;
  }
}

function closeModal() {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  gameForm.reset();
  renderImagePreview('');
  editingId = null;
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const existingGame = editingId ? games.find((game) => game.id === editingId) : null;
  const selectedImage = fileInput.files[0];
  const selectedAttachment = attachmentInput.files[0];

  let coverImage = existingGame?.coverImage || null;
  let imageFileName = existingGame?.imageFileName || null;
  let fileName = existingGame?.fileName || null;

  if (selectedImage) {
    if (!selectedImage.type.startsWith('image/')) {
      alert('Please choose an image file for the cover.');
      return;
    }

    try {
      coverImage = await readFileAsDataURL(selectedImage);
      imageFileName = selectedImage.name;
    } catch (error) {
      console.error(error);
      alert('Could not read the selected image.');
      return;
    }
  }

  if (selectedAttachment) {
    fileName = selectedAttachment.name;
  }

  const newGame = {
    id: editingId || crypto.randomUUID(),
    title: titleInput.value.trim(),
    platform: platformInput.value.trim(),
    genre: genreInput.value.trim(),
    rating: ratingInput.value ? Number(ratingInput.value) : null,
    coverImage,
    imageFileName,
    fileName,
    status: statusInput.value,
  };

  if (editingId) {
    games = games.map((game) => {
      if (game.id !== editingId) return game;
      return newGame;
    });
  } else {
    games.unshift(newGame);
  }

  saveGames();
  renderLibrary();
  closeModal();
}

function handleLibraryClick(event) {
  const downloadButton = event.target.closest('.download-btn');

  if (downloadButton) {
    const id = downloadButton.dataset.id;
    const game = games.find((item) => item.id === id);

    if (game?.title === 'Prism Launcher') {
      const installerFileName = 'PrismLauncher-Windows-MSVC-Setup-11.0.3.exe';
      const installerPath = `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}${installerFileName}`;
      const link = document.createElement('a');
      link.href = installerPath;
      link.download = installerFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
}

function setupListeners() {
  openAddModalButton.addEventListener('click', () => openModal());
  closeModalButton.addEventListener('click', closeModal);
  cancelButton.addEventListener('click', closeModal);
  gameForm.addEventListener('submit', handleFormSubmit);
  libraryContainer.addEventListener('click', handleLibraryClick);
  searchInput.addEventListener('input', renderLibrary);
  filterStatus.addEventListener('change', renderLibrary);
  filterPlatform.addEventListener('change', renderLibrary);
  fileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) {
      renderImagePreview('');
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.');
      fileInput.value = '';
      renderImagePreview('');
      return;
    }

    readFileAsDataURL(file)
      .then((dataUrl) => renderImagePreview(dataUrl))
      .catch(() => renderImagePreview(''));
  });
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
}

function init() {
  loadGames();
  setupListeners();
  renderLibrary();
}

init();
