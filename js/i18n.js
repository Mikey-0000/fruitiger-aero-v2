/* ========================================
   AERO OS - LANGUAGE PACKS (v2.5)
   English, Espanol, Francais, Deutsch.
   Translates visible interface text and tooltips in whichever
   document loads it (the shell and every app that loads app-base.js).
   ======================================== */

(() => {

    "use strict";

    if (window.__aeroI18n) return;

    const KEY = "aeroSystemSettingsV1";

    // [English, Spanish, French, German]
    const TABLE = [
        ["Search programs", "Buscar programas", "Rechercher des programmes", "Programme durchsuchen"],
        ["Aero Net", "Aero Net", "Aero Net", "Aero Net"],
        ["File Explorer", "Explorador de archivos", "Explorateur de fichiers", "Datei-Explorer"],
        ["Media Player", "Reproductor multimedia", "Lecteur multimédia", "Medienwiedergabe"],
        ["Notepad", "Bloc de notas", "Bloc-notes", "Editor"],
        ["Settings", "Configuración", "Paramètres", "Einstellungen"],
        ["Recycle Bin", "Papelera de reciclaje", "Corbeille", "Papierkorb"],
        ["All Programs", "Todos los programas", "Tous les programmes", "Alle Programme"],
        ["Documents", "Documentos", "Documents", "Dokumente"],
        ["Music", "Música", "Musique", "Musik"],
        ["Pictures", "Imágenes", "Images", "Bilder"],
        ["Downloads", "Descargas", "Téléchargements", "Downloads"],
        ["Desktop", "Escritorio", "Bureau", "Desktop"],
        ["Control Panel", "Panel de control", "Panneau de configuration", "Systemsteuerung"],
        ["Shut down", "Apagar", "Arrêter", "Herunterfahren"],
        ["Restart", "Reiniciar", "Redémarrer", "Neu starten"],
        ["Lock", "Bloquear", "Verrouiller", "Sperren"],
        ["Run…", "Ejecutar…", "Exécuter…", "Ausführen…"],
        ["Install AERO OS", "Instalar AERO OS", "Installer AERO OS", "AERO OS installieren"],
        ["Back", "Atrás", "Retour", "Zurück"],
        ["Recent", "Recientes", "Récents", "Zuletzt verwendet"],
        ["Pinned", "Anclados", "Épinglés", "Angeheftet"],
        ["Accessories", "Accesorios", "Accessoires", "Zubehör"],
        ["Internet and Mail", "Internet y correo", "Internet et courrier", "Internet und E-Mail"],
        ["Games", "Juegos", "Jeux", "Spiele"],
        ["Media", "Multimedia", "Multimédia", "Medien"],
        ["System Tools", "Herramientas del sistema", "Outils système", "Systemprogramme"],
        ["Personalise", "Personalizar", "Personnaliser", "Anpassen"],
        ["Themes & Effects", "Temas y efectos", "Thèmes et effets", "Designs und Effekte"],
        ["Gadgets…", "Gadgets…", "Gadgets…", "Gadgets…"],
        ["Next wallpaper", "Siguiente fondo", "Fond suivant", "Nächster Hintergrund"],
        ["Start screensaver", "Iniciar salvapantallas", "Lancer l'économiseur", "Bildschirmschoner starten"],
        ["Refresh", "Actualizar", "Actualiser", "Aktualisieren"],
        ["New folder", "Nueva carpeta", "Nouveau dossier", "Neuer Ordner"],
        ["New shortcut…", "Nuevo acceso directo…", "Nouveau raccourci…", "Neue Verknüpfung…"],
        ["New sticky note", "Nueva nota adhesiva", "Nouvelle note adhésive", "Neue Haftnotiz"],
        ["Auto-arrange icons", "Ordenar iconos", "Organiser les icônes", "Symbole anordnen"],
        ["Next virtual desktop", "Siguiente escritorio virtual", "Bureau virtuel suivant", "Nächster virtueller Desktop"],
        ["Wallpaper for this desktop", "Fondo de este escritorio", "Fond de ce bureau", "Hintergrund für diesen Desktop"],
        ["Take a screenshot", "Hacer una captura", "Prendre une capture", "Screenshot aufnehmen"],
        ["Show aquarium", "Mostrar acuario", "Afficher l'aquarium", "Aquarium anzeigen"],
        ["Hide aquarium", "Ocultar acuario", "Masquer l'aquarium", "Aquarium ausblenden"],
        ["Aquarium", "Acuario", "Aquarium", "Aquarium"],
        ["Click the water to feed. Click a fish to say hi.", "Toca el agua para dar de comer. Toca un pez para saludar.", "Cliquez sur l'eau pour nourrir. Cliquez sur un poisson pour le saluer.", "Aufs Wasser klicken zum Füttern. Fisch anklicken zum Begrüßen."],
        ["Notifications", "Notificaciones", "Notifications", "Benachrichtigungen"],
        ["Do not disturb", "No molestar", "Ne pas déranger", "Nicht stören"],
        ["Clear all", "Borrar todo", "Tout effacer", "Alle löschen"],
        ["No new notifications.", "No hay notificaciones nuevas.", "Aucune nouvelle notification.", "Keine neuen Benachrichtigungen."],
        ["Run", "Ejecutar", "Exécuter", "Ausführen"],
        ["Cancel", "Cancelar", "Annuler", "Abbrechen"],
        ["OK", "Aceptar", "OK", "OK"],
        ["Keyboard shortcuts", "Atajos de teclado", "Raccourcis clavier", "Tastenkürzel"],
        ["Open", "Abrir", "Ouvrir", "Öffnen"],
        ["Rename", "Cambiar nombre", "Renommer", "Umbenennen"],
        ["Delete", "Eliminar", "Supprimer", "Löschen"],
        ["Restore", "Restaurar", "Restaurer", "Wiederherstellen"],
        ["Copy", "Copiar", "Copier", "Kopieren"],
        ["Cut", "Cortar", "Couper", "Ausschneiden"],
        ["Paste", "Pegar", "Coller", "Einfügen"],
        ["New Folder", "Nueva carpeta", "Nouveau dossier", "Neuer Ordner"],
        ["New File", "Nuevo archivo", "Nouveau fichier", "Neue Datei"],
        ["Aero Terminal", "Terminal Aero", "Terminal Aero", "Aero-Terminal"],
        ["Task Manager", "Administrador de tareas", "Gestionnaire des tâches", "Task-Manager"],
        ["Photo Viewer", "Visor de fotos", "Visionneuse de photos", "Fotoanzeige"],
        ["Aero Paint", "Aero Paint", "Aero Paint", "Aero Paint"],
        ["Clock", "Reloj", "Horloge", "Uhr"],
        ["Aero Mail", "Aero Correo", "Aero Courrier", "Aero Mail"],
        ["Calculator", "Calculadora", "Calculatrice", "Rechner"],
        ["To-Do", "Tareas", "À faire", "Aufgaben"],
        ["Sound Recorder", "Grabadora de sonidos", "Enregistreur vocal", "Sprachrekorder"],
        ["Bloop Helper", "Asistente Bloop", "Assistant Bloop", "Bloop-Assistent"],
        ["Control Panel Home", "Inicio del panel de control", "Accueil du panneau", "Startseite der Systemsteuerung"],
        ["Personalisation", "Personalización", "Personnalisation", "Anpassung"],
        ["Window Appearance", "Aspecto de ventanas", "Apparence des fenêtres", "Fensterdarstellung"],
        ["Desktop Settings", "Ajustes del escritorio", "Paramètres du bureau", "Desktop-Einstellungen"],
        ["System Sounds", "Sonidos del sistema", "Sons système", "Systemklänge"],
        ["Accessibility & Backup", "Accesibilidad y copia", "Accessibilité et sauvegarde", "Barrierefreiheit und Sicherung"],
        ["Date and Time", "Fecha y hora", "Date et heure", "Datum und Uhrzeit"],
        ["System Information", "Información del sistema", "Informations système", "Systeminformationen"],
        ["Restore Defaults", "Restaurar valores", "Rétablir les valeurs", "Standard wiederherstellen"],
        ["Theme Editor", "Editor de temas", "Éditeur de thèmes", "Design-Editor"],
        ["Language", "Idioma", "Langue", "Sprache"],
        ["New mail", "Nuevo correo", "Nouveau message", "Neue E-Mail"],
        ["Reply", "Responder", "Répondre", "Antworten"],
        ["Inbox", "Entrada", "Boîte de réception", "Posteingang"],
        ["Sent", "Enviados", "Envoyés", "Gesendet"],
        ["Trash", "Papelera", "Corbeille", "Papierkorb"],
        ["No messages.", "No hay mensajes.", "Aucun message.", "Keine Nachrichten."],
        ["Select a message to read it.", "Elige un mensaje para leerlo.", "Choisissez un message à lire.", "Nachricht zum Lesen auswählen."],
        ["Send", "Enviar", "Envoyer", "Senden"],
        ["Discard", "Descartar", "Abandonner", "Verwerfen"],
        ["Add", "Añadir", "Ajouter", "Hinzufügen"],
        ["All", "Todas", "Toutes", "Alle"],
        ["Done", "Hechas", "Terminées", "Erledigt"],
        ["Clear completed", "Borrar completadas", "Effacer les terminées", "Erledigte löschen"],
        ["Nothing here. Enjoy the calm.", "Nada por aquí. Disfruta la calma.", "Rien ici. Profitez du calme.", "Nichts hier. Genieße die Ruhe."],
        ["Ask", "Preguntar", "Demander", "Fragen"],
        ["Applications", "Aplicaciones", "Applications", "Anwendungen"],
        ["Performance", "Rendimiento", "Performances", "Leistung"],
        ["End task", "Finalizar tarea", "Fin de tâche", "Task beenden"],
        ["Save to Music", "Guardar en Música", "Enregistrer dans Musique", "In Musik speichern"],
        ["Slideshow", "Presentación", "Diaporama", "Diashow"],
        ["Set as wallpaper", "Usar de fondo", "Définir comme fond", "Als Hintergrund festlegen"],
        ["Change date and time settings…", "Cambiar fecha y hora…", "Modifier la date et l'heure…", "Datum und Uhrzeit ändern…"],
        ["Welcome to AERO OS", "Bienvenido a AERO OS", "Bienvenue dans AERO OS", "Willkommen bei AERO OS"],
        ["Your desktop is ready.", "Tu escritorio está listo.", "Votre bureau est prêt.", "Dein Desktop ist bereit."]
    ];

    const LANGS = ["en", "es", "fr", "de"];

    const DICT = { es: new Map(), fr: new Map(), de: new Map() };

    TABLE.forEach(row => { for (let i = 1; i < 4; i++) DICT[LANGS[i]].set(row[0], row[i]); });

    const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CANVAS", "SVG", "CODE", "PRE", "NOSCRIPT"]);

    const ATTRS = ["title", "aria-label", "placeholder"];

    const textState = new WeakMap();

    const attrState = new WeakMap();

    let lang = "en";

    function currentLang() {

        try { const value = JSON.parse(localStorage.getItem(KEY) || "{}")?.language; return LANGS.includes(value) ? value : "en"; }
        catch { return "en"; }

    }

    function translate(text, to) {

        if (to === "en") return null;

        const match = text.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}][\s\S]*?)(\s*)$/u);

        if (!match) return null;

        const out = DICT[to].get(match[2]);

        return out ? match[1] + out + match[3] : null;

    }

    function doText(node) {

        const state = textState.get(node);

        // Skip text the page changed after we translated it: treat the new value as a fresh original

        const original = state && node.nodeValue === state.out ? state.orig : node.nodeValue;

        const out = translate(original, lang);

        if (out) {

            if (node.nodeValue !== out) node.nodeValue = out;

            textState.set(node, { orig: original, out });

        } else if (state) {

            if (node.nodeValue === state.out) node.nodeValue = state.orig;

            textState.delete(node);

        }

    }

    function doAttrs(el) {

        let record = attrState.get(el);

        ATTRS.forEach(name => {

            if (!el.hasAttribute(name)) return;

            const now = el.getAttribute(name);

            const known = record?.[name];

            const original = known && now === known.out ? known.orig : now;

            const out = translate(original, lang);

            if (out) {

                if (now !== out) el.setAttribute(name, out);

                record ||= {};

                record[name] = { orig: original, out };

                attrState.set(el, record);

            } else if (known) {

                if (now === known.out) el.setAttribute(name, known.orig);

                delete record[name];

            }

        });

    }

    function walk(root) {

        if (!root) return;

        if (root.nodeType === 3) { if (!SKIP.has(root.parentNode?.nodeName?.toUpperCase())) doText(root); return; }

        if (root.nodeType !== 1 || SKIP.has(root.nodeName.toUpperCase())) return;

        doAttrs(root);

        const tree = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
            acceptNode: node => node.nodeType === 1 && SKIP.has(node.nodeName.toUpperCase()) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });

        let node;

        while ((node = tree.nextNode())) {

            if (node.nodeType === 3) doText(node);
            else doAttrs(node);

        }

    }

    let queued = new Set();

    let frame = 0;

    function flush() {

        frame = 0;

        const batch = queued;

        queued = new Set();

        observer.disconnect();

        batch.forEach(node => { if (node.isConnected) walk(node); });

        observe();

    }

    const observer = new MutationObserver(records => {

        for (const record of records) {

            if (record.type === "childList") record.addedNodes.forEach(node => queued.add(node));
            else queued.add(record.target);

        }

        if (!frame && queued.size) frame = requestAnimationFrame(flush);

    });

    function observe() {

        if (lang === "en" && !document.documentElement.dataset.i18nTouched) return;

        observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });

    }

    function apply() {

        const next = currentLang();

        const changed = next !== lang;

        lang = next;

        document.documentElement.lang = lang;

        if (lang !== "en") document.documentElement.dataset.i18nTouched = "1";

        if (changed || lang !== "en") { observer.disconnect(); walk(document.body); observe(); }

    }

    window.__aeroI18n = { apply, translate: text => translate(text, lang) || text, lang: () => lang };

    window.addEventListener("storage", event => { if (event.key === KEY) apply(); });

    if (document.body) apply();
    else document.addEventListener("DOMContentLoaded", apply);

    // Late-built UI (apps made by the factory, flyouts) is picked up by the observer; do one more pass after load

    window.addEventListener("load", () => setTimeout(apply, 1500));

})();
