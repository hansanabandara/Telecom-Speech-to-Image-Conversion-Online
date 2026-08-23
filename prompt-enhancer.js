const keywordLibrary = require('./prompt-keywords.json');

const categoryTerms = {
    router: /router|wi[ -]?fi|modem|gateway|red light|blinking light|status light|ethernet cable|internet is down|internet down/i,
    iot: /iot|internet of things|smart meter|sensor network|connected device|telemetry|lorawan|lora|m2m|machine to machine/i,
    voip: /voip|voice over ip|ip phone|sip|softphone|unified communications|video conference|telephony/i,
    cybersecurity: /cybersecurity|cyber security|firewall|intrusion|soc |security operations|zero trust|encryption|threat monitoring|ransomware/i,
    emergency: /emergency|disaster response|first responder|public safety|incident command|resilient communications|backup link/i,
    microwave: /microwave backhaul|microwave link|point.to.point radio|ptp link|parabolic antenna|relay site/i,
    cloud: /cloud infrastructure|cloud data center|hybrid cloud|edge computing|edge site|container cluster|virtual machine/i,
    power: /power system|electricity|generator|battery backup|ups|inverter|rectifier|transformer|solar panel|power distribution/i,
    fiberoptic: /fiber optic|fibre optic|optical fiber|ftth|fttx|gpon|xgs-pon|otdr|fiber splice|fusion splice/i,
    datacenter: /data center|datacenter|server room|server rack|colocation|raised floor|data hall/i,
    maintenance: /maintenance|technician|repair|installation|inspection|fault|outage|restoration|cable tester|field work/i,
    broadcast: /broadcast|transmitter|television|radio station|studio|headend|modulation|encoder|decoder/i,
    mobile: /mobile|cellular|4g|5g|lte|nr |cell site|cell tower|macro cell|small cell|coverage|radio access|radio unit|antenna|wireless/i,
    network: /network|switch|router|data center|datacenter|noc|network operations|ethernet|ip |server|patch panel|sfp|transceiver|ups|rack/i,
    broadband: /broadband|fiber|fibre|ftth|fttx|pon|gpon|xgs-pon|last.mile|optical network terminal|ont|splice|internet/i,
    satellite: /satellite|vsat|dish|satcom|uplink|downlink|earth station|microwave link/i,
    undersea: /submarine|undersea|subsea|shore-end|shore end|cable landing|landing station|marine fiber|international connectivity/i
};

function chooseSetting(prompt, category) {
    if (category === 'router') {
        return keywordLibrary.settings[keywordLibrary.settings.length - 1];
    }

    const score = [...prompt].reduce((total, character) => total + character.charCodeAt(0), 0);
    return keywordLibrary.settings[score % keywordLibrary.settings.length];
}

function chooseCategory(prompt) {
    const priority = ['router', 'iot', 'voip', 'cybersecurity', 'emergency', 'maintenance', 'fiberoptic', 'datacenter', 'power', 'broadcast', 'microwave', 'cloud', 'mobile', 'satellite', 'undersea', 'broadband', 'network'];
    return priority.find(category => categoryTerms[category].test(prompt));
}

function enhancePrompt(prompt) {
    const cleanPrompt = String(prompt || '').trim();

    if (!cleanPrompt) {
        return keywordLibrary.base.concat(keywordLibrary.settings[0], keywordLibrary.visualStyles).join(', ');
    }

    const category = chooseCategory(cleanPrompt);
    const categoryKeywords = category ? keywordLibrary.categories[category] : [];

    const selectedKeywords = [
        ...keywordLibrary.base,
        chooseSetting(cleanPrompt, category),
        ...categoryKeywords,
        ...keywordLibrary.visualStyles
    ];

    return `${cleanPrompt}, ${[...new Set(selectedKeywords)].join(', ')}`;
}

module.exports = { enhancePrompt };