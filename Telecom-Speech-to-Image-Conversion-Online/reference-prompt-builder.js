const DEFAULT_REFERENCE_RULES = [
  { trigger: ['router', 'modem', 'wifi', 'wi-fi', 'gateway'], label: 'SLT WiFi router or modem model' },
  { trigger: ['fiber', 'fibre', 'gpon', 'ont', 'optical network terminal'], label: 'SLT fiber router or GPON ONT' },
  { trigger: ['peo tv', 'set top box', 'set-top box', 'tv'], label: 'SLT PEO TV set-top box' },
  { trigger: ['telephone', 'landline', 'phone line', 'wall jack', 'fixed line'], label: 'fixed-line telephone connection' },
  { trigger: ['broadband', 'internet', 'connection'], label: 'SLT broadband equipment' }
];

function matchReferenceRule(prompt) {
  const lower = String(prompt || '').toLowerCase();
  for (const rule of DEFAULT_REFERENCE_RULES) {
    if (rule.trigger.some((word) => lower.includes(word))) {
      return rule.label;
    }
  }
  return 'SLT telecom equipment';
}

function detectIssue(prompt) {
  const lower = String(prompt || '').toLowerCase();

  if (/no internet|internet down|offline|outage|disconnect|dead connection|not working/.test(lower)) {
    return 'internet outage or no connection';
  }
  if (/slow|buffering|unstable|lag|weak signal|poor signal/.test(lower)) {
    return 'slow or unstable connectivity';
  }
  if (/no signal|no picture|missing channels|bad picture|tv/.test(lower)) {
    return 'signal or picture issue';
  }
  if (/telephone|landline|dial tone|voice|call/.test(lower)) {
    return 'telephone line or voice problem';
  }
  if (/router|modem|wifi|wi-fi|gateway/.test(lower)) {
    return 'router or WiFi problem';
  }

  return 'telecom service problem';
}

function chooseSetting(prompt) {
  const settings = [
    'home environment',
    'service desk',
    'residential living room',
    'small office setup',
    'household network setup',
    'customer support desk'
  ];

  const score = [...String(prompt || '')].reduce((total, char) => total + char.charCodeAt(0), 0);
  return settings[score % settings.length];
}

function buildSystemPrompt(systemPrompt = '') {
  if (!systemPrompt || !String(systemPrompt).trim()) {
    return 'You are creating a realistic telecom support image, no humans, you will get a transcription of a dialog between a customer and a customer support operator or a complaint, generate the image to depect/visualize the problem';
  }
  return String(systemPrompt).trim();
}

function buildReferencePrompt(prompt, systemPrompt = '', reference = null) {
  const cleanPrompt = String(prompt || '').trim();

  if (!cleanPrompt) {
    return 'SLT telecom customer complaint scene in a home setting. Customer is explaining a service problem to a technician while pointing at the device, with clear dialogue and realistic telecom support details, no captions, no text, no logos, no watermark.';
  }

  const referenceLabel = reference || matchReferenceRule(cleanPrompt);
  const issue = detectIssue(cleanPrompt);
  const setting = chooseSetting(cleanPrompt);
  const systemInstruction = buildSystemPrompt(systemPrompt);

  return `${systemInstruction}\n\nUser request: ${cleanPrompt}\nReference context: ${referenceLabel} in a ${setting}. The scene concerns ${issue}. Preserve the requested subject and follow the system instructions above. No captions, no text, no logos, no watermark.`;
}

module.exports = {
  DEFAULT_REFERENCE_RULES,
  matchReferenceRule,
  detectIssue,
  chooseSetting,
  buildSystemPrompt,
  buildReferencePrompt
};
