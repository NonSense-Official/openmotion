import { getDirectChildElements } from '../easing/easing.js';

function attributeText(node, name, fallback = '') {
  return node.getAttribute(name) || fallback;
}

function attributeNumber(node, name, fallback = 0) {
  return parseFloat(node.getAttribute(name)) || fallback;
}

function firstChildNamed(node, tagName) {
  return getDirectChildElements(node, tagName)[0];
}

function childValueNumber(node, tagName, fallback) {
  const child = firstChildNamed(node, tagName);
  return child ? parseFloat(child.getAttribute('value')) || fallback : fallback;
}

function serializeXmlNode(node) {
  if (!node) return '';
  if (typeof node.outerHTML === 'string') return node.outerHTML;

  const attributes = Object.entries(node.attributes || {})
    .map(([name, value]) => ` ${name}="${String(value).replace(/"/g, '&quot;')}"`)
    .join('');
  const tagName = node.tagName || 'node';
  const innerMarkup = (node.children || []).map(serializeXmlNode).join('');
  const text = node.textContent ? node.textContent.trim() : '';
  return innerMarkup || text
    ? `<${tagName}${attributes}>${innerMarkup}${text}</${tagName}>`
    : `<${tagName}${attributes} />`;
}

function loadXmlRoot(xmlText, filename, rootTag, invalidMessage) {
  const documentNode = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (documentNode.getElementsByTagName('parsererror').length) {
    throw new Error(filename + invalidMessage);
  }
  let root = documentNode.documentElement;
  if (!root || root.tagName !== rootTag) {
    root = documentNode.getElementsByTagName(rootTag)[0];
  }
  if (!root) {
    throw new Error(filename + ': could not find element <' + rootTag + '>.');
  }
  return root;
}

function getChildElementsByTag(parentNode, tagName) {
  if (!parentNode?.children) return [];
  return Array.from(parentNode.children).filter(child => !tagName || child.tagName === tagName);
}

export {
  attributeText,
  attributeNumber,
  firstChildNamed,
  childValueNumber,
  serializeXmlNode,
  loadXmlRoot,
  getChildElementsByTag
};
