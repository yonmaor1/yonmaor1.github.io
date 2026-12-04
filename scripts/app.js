let first_time = true;
let user_figured_it_out = false;

const pages = {
    'top-left': 'about',
    'top-right': 'gallery',
    'bottom-left': 'teaching',
    'bottom-right': 'projects'
};

const ids = Object.keys(pages).map(id => `desktop-${id}`);

// url hashes for each corner, e.g. yonmaor.com/#about
const routes = {
    'about': 'top-left',
    'art': 'top-right',
    'teaching': 'bottom-left',
    'projects': 'bottom-right'
};

function corner_from_hash() {
    return routes[window.location.hash.slice(1)];
}

// keep the url in sync with the open corner (null clears the hash)
function set_hash(corner) {
    const name = Object.keys(routes).find(key => routes[key] === corner);
    const hash = name ? `#${name}` : '';
    if (window.location.hash === hash) return;
    history.replaceState(null, '', hash || window.location.pathname + window.location.search);
}

document.addEventListener('DOMContentLoaded', () => {

    // load content for each corner
    Object.keys(pages).forEach(id => {
        fetch(`pages/${pages[id]}.html`)
            .then(response => response.text())
            .then(data => {
                document.getElementById(`desktop-${id}`).innerHTML = data;
                // document.getElementById(id).style.display = 'block';
            })
            .then(() => {
                if (pages[id] == 'gallery') {
                    createGallery();
                    initGalleryToggle();
                }
            })
            .catch(error => console.error('Error fetching content:', error));
    });

    // lines
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // make rectangle draggable
    const card = document.getElementById('draggable-rectangle');

    // center the rectangle initially
    card.style.left = `${(window.innerWidth - card.offsetWidth) / 2}px`;
    card.style.top = `${(window.innerHeight - card.offsetHeight) / 2}px`;

    draw_lines(ctx, card, canvas);

    card.addEventListener('mousedown', on_mouse_down);

    let rect_initial_x, rect_initial_y;
    let mouse_initial_x, mouse_initial_y;
    function on_mouse_down(event) {
        mouse_initial_x = event.clientX;
        mouse_initial_y = event.clientY;

        rect_initial_x = card.offsetLeft;
        rect_initial_y = card.offsetTop;

        document.addEventListener('mousemove', on_mouse_move);
        document.addEventListener('mouseup', on_mouse_up);
    }

    function on_mouse_move(event) {
        const offset_x = event.clientX - mouse_initial_x;
        const offset_y = event.clientY - mouse_initial_y;

        const x = constrain(rect_initial_x + offset_x, 0, window.innerWidth - card.offsetWidth);
        const y = constrain(rect_initial_y + offset_y, 0, window.innerHeight - card.offsetHeight);

        move_card(x, y);
    }

    function move_card(x, y) {
        card.style.left = `${x}px`;
        card.style.top = `${y}px`;

        if (!check_corners(x, y)){
            draw_lines(ctx, card, canvas);
            remove_dark_mode();
        } else {
            clear_canvas(ctx, canvas.width, canvas.height);
            set_dark_mode();
        }
    }

    // send the card to a corner (or back to the center if none)
    function place_card(corner) {
        if (!corner) {
            move_card((window.innerWidth - card.offsetWidth) / 2, (window.innerHeight - card.offsetHeight) / 2);
            return;
        }
        const [vertical, horizontal] = corner.split('-');
        const x = horizontal === 'left' ? 0 : window.innerWidth - card.offsetWidth;
        const y = vertical === 'top' ? 0 : window.innerHeight - card.offsetHeight;
        move_card(x, y);
    }

    function on_mouse_up(event) { 
        document.removeEventListener('mousemove', on_mouse_move);
        document.removeEventListener('mouseup', on_mouse_up);
    }

    // show / hide corners
    function check_corners(x, y) {

        const threshold = 1; // Distance from corner to trigger navigation

        let corner;
        if (x <= threshold && y <= threshold) {
            corner = 'top-left';
        } else if (x + card.offsetWidth >= window.innerWidth - threshold && y <= threshold) {
            corner = 'top-right';
        } else if (x <= threshold && y + card.offsetHeight>= window.innerHeight - threshold) {
            corner = 'bottom-left';
        } else if (x + card.offsetWidth >= window.innerWidth - threshold && y + card.offsetHeight >= window.innerHeight - threshold) {
            corner = 'bottom-right';
        } else {
            clear_content(ids);
            set_hash(null);
            return false;
        }

        load_content(`desktop-${corner}`);
        set_hash(corner);

        user_figured_it_out = true;
        hide_flashing_hint()
        return true
    }

    clear_content(ids);

    // open the corner named in the url, e.g. /#about (mobile handles its own)
    const is_mobile = window.matchMedia("(max-width: 768px)").matches;
    if (!is_mobile && corner_from_hash()) {
        place_card(corner_from_hash());
    }
    window.addEventListener('hashchange', () => {
        if (!window.matchMedia("(max-width: 768px)").matches) place_card(corner_from_hash());
    });

    setTimeout(() => {
        if (!user_figured_it_out) {
            show_flashing_hint();
            user_figured_it_out = true;
        }
    }, 10000);

});

window.addEventListener('resize', () => {
    const card = document.getElementById('draggable-rectangle');
    const x = card.offsetLeft;
    const y = card.offsetTop;

    if (x + card.offsetWidth >= window.innerWidth) {
        card.style.left = `${window.innerWidth - card.offsetWidth}px`;
    } if (y + card.offsetHeight >= window.innerHeight) {
        card.style.top = `${window.innerHeight - card.offsetHeight}px`;
    }

    const canvas = document.getElementById('canvas');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    draw_lines(canvas.getContext('2d'), card, canvas);
});

// navigation hint
let hint_interval;
function show_flashing_hint() {
    if (user_figured_it_out) return;
    const hint = document.getElementById('nav-hint');
    hint.style.display = 'block';
    hint_interval = setInterval(() => {
        hint.classList.toggle('flash');
    }, 700);
}

function hide_flashing_hint() {
    const hint = document.getElementById('nav-hint');
    hint.style.display = 'none';
    clearInterval(hint_interval);
}

// art page
function appendGallerySectionHeader(gallery, title) {
    const sectionHeader = document.createElement('div');
    sectionHeader.textContent = title;
    sectionHeader.classList.add('gallery-section-header');
    gallery.appendChild(sectionHeader);
}

function appendGalleryItem(gallery, piece) {
    const item = document.createElement('div');
    item.classList.add('gallery-item');

    const img = document.createElement('img');
    img.src = piece.img;
    img.alt = piece.name;

    const description = document.createElement('div');
    description.classList.add('description');

    const title = document.createElement('h2');
    title.textContent = piece.name;

    const medium = document.createElement('p');
    medium.textContent = piece.medium;

    description.appendChild(title);
    description.appendChild(medium);
    item.appendChild(img);
    item.appendChild(description);
    gallery.appendChild(item);

    item.addEventListener('click', () => {
        if (piece.link) {
            window.open(piece.link, '_blank', 'noopener,noreferrer');
        } else {
            openLightbox(piece, gallery);
        }
    });
}

// enlarge a piece's image over a blurred backdrop; click anywhere to close.
// the backdrop blurs the whole page, but the image is centered within the
// gallery's content column so the empty column beside it stays clear.
function openLightbox(piece, gallery) {
    const overlay = document.createElement('div');
    overlay.classList.add('lightbox');

    const frame = document.createElement('div');
    frame.classList.add('lightbox-frame');

    const section = gallery.closest('.content');
    if (section) {
        const rect = section.getBoundingClientRect();
        frame.style.left = `${rect.left}px`;
        frame.style.width = `${rect.width}px`;

        if (piece.blurb) {
            const blurb = document.createElement('div');
            blurb.classList.add('lightbox-blurb');
            blurb.style.left = `${rect.right}px`;
            blurb.style.width = `${window.innerWidth - rect.right}px`;
            appendBlurb(blurb, piece.blurb);
            overlay.appendChild(blurb);
        }
    } else {
        frame.style.left = '0';
        frame.style.width = '100%';
    }

    const img = document.createElement('img');
    img.src = piece.img;
    img.alt = piece.name;

    frame.appendChild(img);
    overlay.appendChild(frame);
    document.body.appendChild(overlay);

    overlay.addEventListener('click', () => overlay.remove());
}

// render blurb text into `container`, turning [text](url) into clickable links
function appendBlurb(container, text) {
    const linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
    let lastIndex = 0;
    let match;
    while ((match = linkPattern.exec(text)) !== null) {
        if (match.index > lastIndex) {
            container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        const anchor = document.createElement('a');
        anchor.href = match[2];
        anchor.textContent = match[1];
        anchor.target = '_blank';
        anchor.rel = 'noopener';
        container.appendChild(anchor);
        lastIndex = linkPattern.lastIndex;
    }
    if (lastIndex < text.length) {
        container.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
}

// group pieces (preserving order) by a key, returning [key, items] pairs
function groupPieces(items, keyFn) {
    const groups = new Map();
    items.forEach(piece => {
        const key = keyFn(piece);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(piece);
    });
    return [...groups.entries()];
}

function renderGalleryByType(gallery) {
    Object.keys(categoryLabels).forEach(category => {
        const items = pieces.filter(piece => piece.category === category);
        if (items.length === 0) return;
        appendGallerySectionHeader(gallery, categoryLabels[category]);
        items.forEach(piece => appendGalleryItem(gallery, piece));
    });
}

function renderGalleryByDate(gallery) {
    // newest first (full yyyymmdd); grouped by year, undated pieces last
    const yearOf = date => (date ? Math.floor(date / 10000) : 'undated');
    const sorted = [...pieces].sort((a, b) => (b.date ?? -Infinity) - (a.date ?? -Infinity));
    const groups = groupPieces(sorted, piece => yearOf(piece.date));
    groups.forEach(([year, items]) => {
        appendGallerySectionHeader(gallery, String(year));
        items.forEach(piece => appendGalleryItem(gallery, piece));
    });
}

function createGallery(galleryId = 'gallery', sortMode = 'date') {
    const gallery = document.getElementById(galleryId);
    gallery.innerHTML = '';

    if (sortMode === 'date') {
        renderGalleryByDate(gallery);
    } else {
        renderGalleryByType(gallery);
    }
}

// wire up the "sort by" toggle within a given gallery container's page
function initGalleryToggle(galleryId = 'gallery') {
    const toggle = document.querySelector(`#${galleryId}`)
        ?.closest('.gallery-container')
        ?.querySelector('.gallery-sort');
    if (!toggle) return;

    toggle.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-sort]');
        if (!button) return;

        toggle.querySelectorAll('button').forEach(b => b.classList.remove('active'));
        button.classList.add('active');

        createGallery(galleryId, button.dataset.sort);
    });
}