import './bootstrap';
import { renderAllDiagrams } from './diagram/render';

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => renderAllDiagrams());
} else {
    renderAllDiagrams();
}
