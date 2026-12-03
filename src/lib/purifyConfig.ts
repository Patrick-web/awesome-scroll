/**
 * DOMPurify settings for README HTML, shared by the native WebView shell (where
 * DOMPurify runs inside the page) and web (where it runs in the app's page).
 * DOMPurify's defaults already drop scripts, event handlers and `javascript:`
 * URLs; this narrows them further to what a README needs.
 */
export const PURIFY_CONFIG = {
  FORBID_TAGS: [
    'style',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'iframe',
    'frame',
    'object',
    'embed',
    'base',
    'link',
    'meta',
    'dialog',
  ],
  FORBID_ATTR: ['action', 'formaction', 'background', 'ping'],
  ADD_ATTR: ['loading', 'decoding'],
};

/** Link and image URLs: http(s), mailto and in-page anchors (data: images are allowed by DOMPurify itself). */
export const PURIFY_URI_PATTERN = '^(?:https?:|mailto:|#)';
