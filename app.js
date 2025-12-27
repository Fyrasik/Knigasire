// ============================================
// ВЕБ-ПРИЛОЖЕНИЕ ДЛЯ ЧТЕНИЯ КНИГИ "В РАЗРЕЖЕННОМ ВОЗДУХЕ"
// ============================================

// ?? ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ
let BookText = "";                    // Полный текст книги из book.txt
let currentPage = 1;                  // Текущая страница
let totalPages = 1;                   // Всего страниц (вычислится автоматически)
let bookmarks = [];                   // Закладки
let notes = [];                       // Заметки
const charsPerPage = 2500;            // Символов на страницу (~1 книжная страница)

// ?? ОСНОВНЫЕ ФУНКЦИИ

// ============================================
// 1. ЗАГРУЗКА КНИГИ ИЗ TXT ФАЙЛА
// ============================================
async function loadBookFromTXT() {
    console.log("?? Загрузка книги из book.txt...");
    
    try {
        // Загружаем твой book.txt файл
        const response = await fetch('book.txt');
        if (!response.ok) {
            throw new Error(`Ошибка: ${response.status}`);
        }
        
        BookText = await response.text();
        
        // Вычисляем общее количество страниц
        totalPages = Math.ceil(BookText.length / charsPerPage);
        
        console.log(`? Книга загружена!`);
        console.log(`   Символов: ${BookText.length}`);
        console.log(`   Страниц: ${totalPages}`);
        console.log(`   Примерное время чтения: ${Math.ceil(totalPages / 20)} часов`);
        
        // Загружаем сохраненные данные
        loadSavedData();
        
        // Показываем первую страницу
        showPage(currentPage);
        
        // Обновляем прогресс
        updateProgress();
        
        return true;
    } catch (error) {
        console.error("? Ошибка загрузки книги:", error);
        
        // Показываем сообщение об ошибке
        document.getElementById('bookContent').innerHTML = `
            <div class="error-message">
                <h3>? Ошибка загрузки книги</h3>
                <p>Файл <strong>book.txt</strong> не найден или не может быть загружен.</p>
                <p><strong>Что делать:</strong></p>
                <ol>
                    <li>Положи файл book.txt в ту же папку, где index.html</li>
                    <li>Запусти через локальный сервер (не просто открой в браузере)</li>
                    <li>В VS Code: установи расширение "Live Server" > Go Live</li>
                    <li>Или в терминале: <code>python -m http.server 8000</code></li>
                </ol>
                <button onclick="loadBookFromTXT()">?? Попробовать снова</button>
            </div>
        `;
        
        return false;
    }
}

// ============================================
// 2. ПОКАЗАТЬ СТРАНИЦУ
// ============================================
function showPage(pageNumber) {
    // Проверяем границы
    if (pageNumber < 1) pageNumber = 1;
    if (pageNumber > totalPages) pageNumber = totalPages;
    
    // Обновляем текущую страницу
    currentPage = pageNumber;
    
    // Получаем текст страницы
    const pageText = getPageText(pageNumber);
    
    // Отображаем в интерфейсе
    document.getElementById('currentPage').textContent = currentPage;
    document.getElementById('totalPages').textContent = totalPages;
    document.getElementById('bookContent').innerHTML = formatPageText(pageText);
    
    // Обновляем кнопки навигации
    updateNavigationButtons();
    
    // Обновляем кнопку закладки
    updateBookmarkButton();
    
    // Обновляем прогресс
    updateProgress();
    
    // Показываем заметки для этой страницы
    showNotesForPage();
    
    // Сохраняем текущую страницу
    saveCurrentPage();
}

// ============================================
// 3. ПОЛУЧИТЬ ТЕКСТ СТРАНИЦЫ
// ============================================
function getPageText(pageNumber) {
    if (!BookText || BookText.length === 0) {
        return "Книга не загружена. Проверь файл book.txt";
    }
    
    const startIndex = (pageNumber - 1) * charsPerPage;
    let endIndex = startIndex + charsPerPage;
    
    // Если это последняя страница
    if (endIndex >= BookText.length) {
        endIndex = BookText.length;
    } else {
        // Не режем слово пополам - ищем последний пробел или точку
        const lastSentenceEnd = BookText.lastIndexOf('. ', endIndex);
        const lastParagraphEnd = BookText.lastIndexOf('\n\n', endIndex);
        const lastSpace = BookText.lastIndexOf(' ', endIndex);
        
        // Выбираем лучшее место для разрыва
        if (lastParagraphEnd > startIndex + charsPerPage * 0.5) {
            endIndex = lastParagraphEnd + 2; // +2 для \n\n
        } else if (lastSentenceEnd > startIndex + charsPerPage * 0.7) {
            endIndex = lastSentenceEnd + 2; // +2 для ". "
        } else if (lastSpace > startIndex + charsPerPage * 0.8) {
            endIndex = lastSpace;
        }
    }
    
    return BookText.substring(startIndex, endIndex).trim();
}

// ============================================
// 4. ФОРМАТИРОВАНИЕ ТЕКСТА СТРАНИЦЫ
// ============================================
function formatPageText(text) {
    if (!text) return "<p>Текст не найден</p>";
    
    let formatted = '';
    const lines = text.split('\n');
    
    for (let line of lines) {
        const trimmed = line.trim();
        
        if (trimmed.length === 0) {
            formatted += '<br>';
        } 
        // Если строка выглядит как заголовок (все заглавные, короткая)
        else if (trimmed === trimmed.toUpperCase() && trimmed.length < 50 && !trimmed.includes('.') && trimmed.length > 5) {
            formatted += `<h3 class="chapter-title">${trimmed}</h3>`;
        }
        // Если строка начинается с "ГЛАВА", "Глава", "CHAPTER"
        else if (trimmed.match(/^(ГЛАВА|Глава|CHAPTER|Chapter|ЧАСТЬ|Часть)\s+\d+/i)) {
            formatted += `<h2 class="chapter-header">${trimmed}</h2>`;
        }
        // Если строка начинается с числа (например, "1." или "10 мая")
        else if (trimmed.match(/^\d+[\.\)\s]/) || trimmed.match(/^\d+\s+[а-яА-Я]/i)) {
            formatted += `<h4 class="section-header">${trimmed}</h4>`;
        }
        // Обычный текст
        else {
            formatted += `<p>${trimmed}</p>`;
        }
    }
    
    // Добавляем номер страницы внизу
    formatted += `
        <div class="page-footer">
            <hr>
            <small>Страница ${currentPage} из ${totalPages}</small>
        </div>
    `;
    
    return formatted;
}

// ============================================
// 5. НАВИГАЦИЯ
// ============================================
function nextPage() {
    if (currentPage < totalPages) {
        showPage(currentPage + 1);
    }
}

function previousPage() {
    if (currentPage > 1) {
        showPage(currentPage - 1);
    }
}

function goToPage(pageNum) {
    const page = parseInt(pageNum);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
        showPage(page);
    }
}

function updateNavigationButtons() {
    // Эти функции будут вызваны из HTML кнопок
    // Автоматически обновляются в showPage()
}

// ============================================
// 6. ПРОГРЕСС И СТАТИСТИКА
// ============================================
function updateProgress() {
    if (totalPages === 0) return;
    
    // Вычисляем процент прочтения
    const percent = Math.round((currentPage / totalPages) * 100);
    
    // Обновляем круговой прогресс (если есть на главном экране)
    const progressCircle = document.querySelector('.progress-bar');
    if (progressCircle) {
        const circumference = 339.3;
        const offset = circumference - (percent / 100) * circumference;
        progressCircle.style.strokeDashoffset = offset;
        document.getElementById('progressPercent').textContent = `${percent}%`;
    }
    
    // Обновляем линейный прогресс в читалке
    const progressFill = document.getElementById('pageProgress');
    if (progressFill) {
        progressFill.style.width = `${percent}%`;
    }
    
    // Обновляем статистику
    updateStats();
}

function updateStats() {
    // Обновляем счетчики на главном экране
    const bookmarksCount = bookmarks.length;
    const notesCount = notes.length;
    
    if (document.getElementById('bookmarksCount')) {
        document.getElementById('bookmarksCount').textContent = bookmarksCount;
    }
    if (document.getElementById('notesCount')) {
        document.getElementById('notesCount').textContent = notesCount;
    }
}

// ============================================
// 7. ЗАКЛАДКИ
// ============================================
function toggleBookmark() {
    const page = currentPage;
    const index = bookmarks.indexOf(page);
    
    if (index === -1) {
        // Добавляем закладку
        bookmarks.push(page);
        bookmarks.sort((a, b) => a - b);
        showToast('?? Страница добавлена в закладки');
    } else {
        // Удаляем закладку
        bookmarks.splice(index, 1);
        showToast('??? Закладка удалена');
    }
    
    updateBookmarkButton();
    updateStats();
    saveBookmarks();
}

function updateBookmarkButton() {
    const btn = document.getElementById('bookmarkBtn');
    if (!btn) return;
    
    const isBookmarked = bookmarks.includes(currentPage);
    
    if (isBookmarked) {
        btn.innerHTML = '<i class="fas fa-bookmark"></i>';
        btn.style.color = '#ff9800';
        btn.title = 'Удалить из закладок';
    } else {
        btn.innerHTML = '<i class="far fa-bookmark"></i>';
        btn.style.color = '';
        btn.title = 'Добавить в закладки';
    }
}

// ============================================
// 8. ЗАМЕТКИ
// ============================================
function showAddNoteModal() {
    document.getElementById('noteModal').classList.add('active');
    document.getElementById('notePage').value = currentPage;
    document.getElementById('noteContent').value = '';
    document.getElementById('noteContent').focus();
}

function closeNoteModal() {
    document.getElementById('noteModal').classList.remove('active');
}

function saveNote() {
    const page = parseInt(document.getElementById('notePage').value);
    const content = document.getElementById('noteContent').value.trim();
    
    if (!content) {
        showToast('Введите текст заметки');
        return;
    }
    
    const newNote = {
        id: Date.now(),
        page: page,
        content: content,
        date: new Date().toLocaleDateString('ru-RU'),
        color: '#4CAF50'
    };
    
    notes.push(newNote);
    saveNotes();
    closeNoteModal();
    showToast('?? Заметка сохранена');
    
    // Если мы на экране заметок, обновляем список
    if (document.getElementById('notesScreen').classList.contains('active')) {
        renderNotesList();
    } else {
        showNotesForPage();
    }
}

function showNotesForPage() {
    const pageNotes = notes.filter(note => note.page === currentPage);
    const notesContainer = document.getElementById('pageNotes');
    
    if (!notesContainer) return;
    
    if (pageNotes.length === 0) {
        notesContainer.innerHTML = '';
        notesContainer.style.display = 'none';
    } else {
        let html = '<div class="page-notes-header"><small>Ваши заметки на этой странице:</small></div>';
        
        pageNotes.forEach(note => {
            html += `
                <div class="page-note" style="border-left-color: ${note.color}">
                    <div class="note-content">${note.content}</div>
                    <small class="note-date">${note.date}</small>
                </div>
            `;
        });
        
        notesContainer.innerHTML = html;
        notesContainer.style.display = 'block';
    }
}

function renderNotesList() {
    const container = document.getElementById('notesList');
    if (!container) return;
    
    if (notes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-sticky-note"></i>
                <h3>Нет заметок</h3>
                <p>Добавьте свою первую заметку</p>
            </div>
        `;
        return;
    }
    
    // Сортируем заметки по страницам
    const sortedNotes = [...notes].sort((a, b) => a.page - b.page);
    
    let html = '';
    sortedNotes.forEach(note => {
        html += `
            <div class="note-card" style="border-left-color: ${note.color}">
                <div class="note-header">
                    <span class="note-page">Страница ${note.page}</span>
                    <span class="note-date">${note.date}</span>
                </div>
                <div class="note-content">${note.content}</div>
                <div class="note-actions">
                    <button class="btn-small" onclick="goToPage(${note.page})">
                        <i class="fas fa-book-open"></i> Перейти
                    </button>
                    <button class="btn-small delete-btn" onclick="deleteNote(${note.id})">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function deleteNote(noteId) {
    notes = notes.filter(note => note.id !== noteId);
    saveNotes();
    renderNotesList();
    showToast('Заметка удалена');
}

// ============================================
// 9. СОХРАНЕНИЕ ДАННЫХ
// ============================================
function saveCurrentPage() {
    localStorage.setItem('book_currentPage', currentPage.toString());
}

function saveBookmarks() {
    localStorage.setItem('book_bookmarks', JSON.stringify(bookmarks));
}

function saveNotes() {
    localStorage.setItem('book_notes', JSON.stringify(notes));
}

function loadSavedData() {
    try {
        // Загружаем текущую страницу
        const savedPage = localStorage.getItem('book_currentPage');
        if (savedPage) {
            const page = parseInt(savedPage);
            if (!isNaN(page) && page >= 1 && page <= totalPages) {
                currentPage = page;
            }
        }
        
        // Загружаем закладки
        const savedBookmarks = localStorage.getItem('book_bookmarks');
        if (savedBookmarks) {
            bookmarks = JSON.parse(savedBookmarks);
        }
        
        // Загружаем заметки
        const savedNotes = localStorage.getItem('book_notes');
        if (savedNotes) {
            notes = JSON.parse(savedNotes);
        }
        
        console.log('?? Данные загружены из localStorage');
    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
    }
}

// ============================================
// 10. УВЕДОМЛЕНИЯ
// ============================================
function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ============================================
// 11. УПРАВЛЕНИЕ ЭКРАНАМИ
// ============================================
function showMainScreen() {
    hideAllScreens();
    document.getElementById('mainScreen').classList.add('active');
    updateProgress();
    updateStats();
}

function showReaderScreen() {
    hideAllScreens();
    document.getElementById('readerScreen').classList.add('active');
    showPage(currentPage);
}

function showNotesScreen() {
    hideAllScreens();
    document.getElementById('notesScreen').classList.add('active');
    renderNotesList();
}

function hideAllScreens() {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    hideSettings();
}

function toggleSettings() {
    document.getElementById('settingsPanel').classList.toggle('active');
}

function hideSettings() {
    document.getElementById('settingsPanel').classList.remove('active');
}

// ============================================
// 12. НАСТРОЙКИ ЧТЕНИЯ
// ============================================
function changeFontSize(delta) {
    const content = document.getElementById('bookContent');
    if (!content) return;
    
    const currentSize = parseInt(window.getComputedStyle(content).fontSize);
    let newSize = currentSize + delta;
    
    // Ограничиваем размер шрифта
    if (newSize < 14) newSize = 14;
    if (newSize > 24) newSize = 24;
    
    content.style.fontSize = `${newSize}px`;
    document.getElementById('fontSizeValue').textContent = `${newSize}px`;
    
    // Сохраняем настройку
    localStorage.setItem('book_fontSize', newSize.toString());
}

function changeFontFamily(font) {
    const content = document.getElementById('bookContent');
    if (content) {
        content.style.fontFamily = font;
        localStorage.setItem('book_fontFamily', font);
    }
}

function changeTheme(theme) {
    document.body.className = `${theme}-theme`;
    localStorage.setItem('book_theme', theme);
    
    // Обновляем активную кнопку темы
    document.querySelectorAll('.theme-option').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.theme === theme) {
            btn.classList.add('active');
        }
    });
}

function changeLineHeight(value) {
    const content = document.getElementById('bookContent');
    if (content) {
        content.style.lineHeight = value;
        localStorage.setItem('book_lineHeight', value);
    }
}

function loadSettings() {
    // Загружаем настройки шрифта
    const savedFontSize = localStorage.getItem('book_fontSize');
    if (savedFontSize && document.getElementById('bookContent')) {
        document.getElementById('bookContent').style.fontSize = `${savedFontSize}px`;
        document.getElementById('fontSizeValue').textContent = `${savedFontSize}px`;
    }
    
    // Загружаем тему
    const savedTheme = localStorage.getItem('book_theme') || 'light';
    changeTheme(savedTheme);
    
    // Загружаем шрифт
    const savedFont = localStorage.getItem('book_fontFamily');
    if (savedFont && document.getElementById('bookContent')) {
        document.getElementById('bookContent').style.fontFamily = savedFont;
        document.getElementById('fontSelect').value = savedFont;
    }
    
    // Загружаем межстрочный интервал
    const savedLineHeight = localStorage.getItem('book_lineHeight');
    if (savedLineHeight && document.getElementById('bookContent')) {
        document.getElementById('bookContent').style.lineHeight = savedLineHeight;
        document.getElementById('lineHeight').value = savedLineHeight;
    }
}

// ============================================
// 13. ГЛОБАЛЬНЫЕ ФУНКЦИИ ДЛЯ HTML
// ============================================
window.continueReading = function() {
    showReaderScreen();
};

window.showMainScreen = showMainScreen;
window.showNotes = showNotesScreen;
window.nextPage = nextPage;
window.previousPage = previousPage;
window.toggleBookmark = toggleBookmark;
window.toggleSettings = toggleSettings;
window.changeFontSize = changeFontSize;
window.changeFontFamily = changeFontFamily;
window.changeTheme = changeTheme;
window.changeLineHeight = changeLineHeight;
window.showAddNoteModal = showAddNoteModal;
window.closeNoteModal = closeNoteModal;
window.saveNote = saveNote;
window.goToPage = goToPage;

// ============================================
// 14. ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ СТРАНИЦЫ
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('?? Приложение запускается...');
    
    // Загружаем настройки
    loadSettings();
    
    // Загружаем книгу
    loadBookFromTXT();
    
    // Настройка свайпов на мобильных устройствах
    setupSwipeGestures();
    
    // Настройка горячих клавиш
    setupKeyboardShortcuts();
    
    console.log('? Приложение готово!');
});

// ============================================
// 15. ДОПОЛНИТЕЛЬНЫЕ ФУНКЦИИ
// ============================================
function setupSwipeGestures() {
    let touchStartX = 0;
    let touchEndX = 0;
    
    document.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
    });
    
    document.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe(touchStartX, touchEndX);
    });
}

function handleSwipe(startX, endX) {
    const swipeThreshold = 50;
    const swipeDistance = endX - startX;
    
    if (Math.abs(swipeDistance) > swipeThreshold) {
        if (swipeDistance > 0) {
            previousPage();
        } else {
            nextPage();
        }
    }
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Работаем только на экране чтения
        if (!document.getElementById('readerScreen').classList.contains('active')) {
            return;
        }
        
        switch(e.key) {
            case 'ArrowLeft':
                previousPage();
                break;
            case 'ArrowRight':
                nextPage();
                break;
            case 'b':
            case 'ь': // Русская раскладка
                toggleBookmark();
                break;
            case 'n':
            case 'т': // Русская раскладка
                showAddNoteModal();
                break;
            case 'Escape':
                showMainScreen();
                break;
        }
    });
}

// ============================================
// 16. ПОИСК ПО ТЕКСТУ
// ============================================
function searchInBook(query) {
    if (!query || !BookText) return [];
    
    const results = [];
    const lowerQuery = query.toLowerCase();
    const lowerBookText = BookText.toLowerCase();
    
    let position = 0;
    while ((position = lowerBookText.indexOf(lowerQuery, position)) !== -1) {
        // Вычисляем номер страницы для результата
        const pageNumber = Math.floor(position / charsPerPage) + 1;
        
        // Получаем контекст (50 символов до и после)
        const start = Math.max(0, position - 50);
        const end = Math.min(BookText.length, position + query.length + 50);
        const context = BookText.substring(start, end);
        
        results.push({
            page: pageNumber,
            position: position,
            context: context
        });
        
        position += query.length;
    }
    
    return results;
}

// ============================================
// 17. СБРОС ДАННЫХ (для отладки)
// ============================================
function resetAppData() {
    if (confirm('Вы уверены? Все закладки и заметки будут удалены.')) {
        localStorage.clear();
        currentPage = 1;
        bookmarks = [];
        notes = [];
        showPage(currentPage);
        showToast('Данные сброшены');
    }
}