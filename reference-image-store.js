const fs = require('fs');
const path = require('path');

const DEFAULT_REFERENCE_TAGS = {
  router: ['router'],
  fiber: ['fiber'],
  tv: ['peo tv', 'tv', 'peo'],
  telephone: ['telephone', 'landline', 'phone line'],
  internet: ['internet', 'broadband', 'connection', 'network', 'signal'],
  // tag: ['tag-alias-1', 'tag-alias-2', etc]
};

// Specific device tags take priority over their generic category tags.
const DEFAULT_SPECIFIC_REFERENCE_TAGS = {
  router: ['ZLT S20 4G LTE', 'ZLTS204GLTE', 'ZTE ZXHN F660', 'ZTEZXHNF660', 'HG180'],
  // fiber: ['model-1'],
  // tv: ['model-2']
};

class ReferenceImageStore {
  constructor(baseDir) {
    this.baseDir = baseDir || path.join(__dirname, '.ref-images');
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }

    this.tagList = { ...DEFAULT_REFERENCE_TAGS };
    this.specificTagList = { ...DEFAULT_SPECIFIC_REFERENCE_TAGS };
    this.store = [];
    this.tagIndex = new Map();
    this.scan();
  }

  normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[\[\]\(\)]/g, ' ')
      .replace(/[^a-z0-9\s,._-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  normalizeTags(value) {
    const raw = this.normalizeText(value);
    if (!raw) return [];

    const parts = raw
      .split(',')
      .flatMap((part) => part.split(/\s+/))
      .map((tag) => tag.replace(/\./g, ' ').trim())
      .filter(Boolean);

    return [...new Set(parts.filter((tag) => tag.length > 1))];
  }

  parseTagPhrases(value) {
    const raw = String(value || '').trim();
    if (!raw) return [];

    return raw
      .split(',')
      .map((tag) => this.normalizeText(tag))
      .filter(Boolean)
      .map((tag) => tag.replace(/\s+/g, ' '))
      .filter((tag) => tag.length > 1);
  }

  getSafeName(value) {
    return this.normalizeText(value)
      .replace(/\s+/g, ' ')
      .replace(/\s/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'reference';
  }

  parseTagsFromName(fileName) {
    const cleanName = path.basename(fileName, path.extname(fileName));
    const tagMatch = cleanName.match(/\[(.*)\]$/);
    if (tagMatch && tagMatch[1]) {
      return this.parseTagPhrases(tagMatch[1]);
    }

    return this.parseTagPhrases(cleanName);
  }

  buildFileName(baseName, tags, originalExt) {
    const ext = originalExt && originalExt.startsWith('.') ? originalExt : '.png';
    const safeBase = this.getSafeName(baseName || 'reference');
    const cleanTags = Array.isArray(tags)
      ? tags.filter(Boolean).map((tag) => String(tag).trim()).filter((tag) => tag.length > 1)
      : [];
    const tagText = cleanTags.length ? `[${cleanTags.join(', ')}]` : '';
    return `${safeBase}${tagText}${ext}`;
  }

  addTagGroup(groupName, aliases) {
    const cleaned = Array.isArray(aliases) ? aliases : [aliases];
    const values = cleaned
      .map((alias) => String(alias || '').trim())
      .filter(Boolean)
      .map((alias) => this.normalizeText(alias).replace(/\s+/g, ' '));

    if (!values.length) {
      return this.tagList;
    }

    this.tagList[groupName] = [...new Set(values)];
    this.tagIndex = this.buildTagIndex();
    return this.tagList;
  }

  extractPromptWords(prompt) {
    return String(prompt || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .map((word) => word.trim())
      .filter(Boolean);
  }

  getSpecificTagsInPrompt(prompt) {
    const queryWords = new Set(this.extractPromptWords(prompt));
    const specificTags = new Set();

    for (const tags of Object.values(this.specificTagList)) {
      for (const tag of tags) {
        const normalizedTag = this.normalizeText(tag);
        if (normalizedTag && queryWords.has(normalizedTag)) {
          specificTags.add(normalizedTag);
        }
      }
    }

    return specificTags;
  }

  getItemSpecificTags(item) {
    const specificTags = new Set(
      Object.values(this.specificTagList)
        .flat()
        .map((tag) => this.normalizeText(tag))
        .filter(Boolean)
    );

    return new Set(
      (item.tags || [])
        .map((tag) => this.normalizeText(tag))
        .filter((tag) => specificTags.has(tag))
    );
  }

  buildTagIndex() {
    const tagIndex = new Map();

    for (const item of this.store) {
      const itemTags = [...new Set([...(item.tags || []), ...(item.trigger ? [item.trigger] : [])])];
      for (const tag of itemTags) {
        const cleanTag = this.normalizeText(tag);
        if (!cleanTag) continue;

        if (!tagIndex.has(cleanTag)) {
          tagIndex.set(cleanTag, []);
        }

        const bucket = tagIndex.get(cleanTag);
        if (!bucket.includes(item)) {
          bucket.push(item);
        }
      }
    }

    for (const group of Object.values(this.tagList)) {
      for (const alias of group) {
        const cleanAlias = this.normalizeText(alias);
        if (!cleanAlias) continue;
        if (!tagIndex.has(cleanAlias)) {
          tagIndex.set(cleanAlias, []);
        }
      }
    }

    return tagIndex;
  }

  expandTagTokens(tags) {
    const unique = new Set();
    const values = Array.isArray(tags) ? tags : [];

    for (const tag of values) {
      const clean = this.normalizeText(tag);
      if (!clean) continue;
      unique.add(clean);
      for (const token of clean.split(/\s+/)) {
        if (token.length > 1) unique.add(token);
      }
    }

    return [...unique];
  }

  matchPromptToTags(prompt) {
    const queryWords = this.extractPromptWords(prompt);
    if (!queryWords.length) return null;

    const querySet = new Set(queryWords);
    const specificTagsInPrompt = this.getSpecificTagsInPrompt(prompt);
    const scoredItems = this.store
      .map((item) => {
        const tagTokens = this.expandTagTokens(item.tags || []);
        let score = 0;

        for (const tag of tagTokens) {
          const cleanTag = this.normalizeText(tag);
          if (!cleanTag) continue;

          if (querySet.has(cleanTag)) {
            score += 5;
          }

          const tagWords = cleanTag.split(/\s+/).filter(Boolean);
          if (tagWords.some((token) => querySet.has(token))) {
            score += 2;
          }
        }

        const itemSpecificTags = this.getItemSpecificTags(item);
        const hasRequestedSpecificTag = [...specificTagsInPrompt]
          .some((tag) => itemSpecificTags.has(tag));

        return { item, score, hasRequestedSpecificTag };
      })
      .filter((entry) => entry.score > 0);

    if (!scoredItems.length) {
      return null;
    }

    const specificMatches = scoredItems.filter((entry) => entry.hasRequestedSpecificTag);
    const candidates = specificTagsInPrompt.size && specificMatches.length
      ? specificMatches
      : scoredItems;

    const bestScore = Math.max(...candidates.map((entry) => entry.score));
    const winners = candidates.filter((entry) => entry.score === bestScore).map((entry) => entry.item);
    return winners[Math.floor(Math.random() * winners.length)] || null;
  }

  scan() {
    if (!fs.existsSync(this.baseDir)) {
      this.store = [];
      this.tagIndex = new Map();
      return [];
    }

    this.store = fs
      .readdirSync(this.baseDir)
      .filter((fileName) => fs.statSync(path.join(this.baseDir, fileName)).isFile())
      .filter((fileName) => /\.(jpg|jpeg|png|webp|gif)$/i.test(fileName))
      .map((fileName) => {
        const tags = this.parseTagsFromName(fileName);
        const trigger = tags[0] || 'reference';
        const publicPath = `/.ref-images/${fileName}`;

        return {
          trigger,
          label: trigger,
          tags,
          fileName,
          path: publicPath,
          createdAt: new Date().toISOString(),
          score: 0
        };
      });

    this.tagIndex = this.buildTagIndex();
    return this.store;
  }

  list() {
    return this.scan().map((item) => ({
      trigger: item.trigger,
      label: item.label,
      tags: item.tags,
      fileName: item.fileName,
      path: item.path,
      createdAt: item.createdAt
    }));
  }

  update(fileName, baseName, tags) {
    const current = this.getByFileName(fileName);
    if (!current) {
      throw new Error('Reference image not found.');
    }

    const cleanTags = (Array.isArray(tags) ? tags : String(tags || '').split(','))
      .map((tag) => String(tag || '').trim())
      .filter((tag) => tag.length > 1);
    if (!cleanTags.length) {
      throw new Error('At least one tag is required.');
    }

    const newFileName = this.makeUniqueFileName(
      this.buildFileName(baseName || path.parse(current.fileName).name, cleanTags, path.extname(current.fileName)),
      current.fileName
    );
    const oldPath = path.join(this.baseDir, current.fileName);
    const newPath = path.join(this.baseDir, newFileName);
    if (oldPath !== newPath) {
      fs.renameSync(oldPath, newPath);
    }

    this.scan();
    return this.getByFileName(newFileName);
  }

  add(trigger, file, label, tags) {
    const cleanTrigger = String(trigger || '').trim();
    if (!cleanTrigger || !file) {
      throw new Error('Both a trigger word and a file are required.');
    }

    const tagList = tags
      ? (Array.isArray(tags) ? tags : String(tags).split(',')).map((tag) => String(tag).trim()).filter(Boolean)
      : this.parseTagPhrases(`${cleanTrigger}, ${label || ''}`);
    const originalExt = path.extname(file.originalname || 'reference.png') || '.png';
    const baseName = this.getSafeName(label || cleanTrigger || 'reference');
    const fileName = this.buildFileName(baseName, tagList.length ? tagList : [cleanTrigger], originalExt);
    const uniqueFileName = this.makeUniqueFileName(fileName);
    const filePath = path.join(this.baseDir, uniqueFileName);

    fs.writeFileSync(filePath, file.buffer);

    const item = {
      trigger: cleanTrigger.toLowerCase(),
      label: label || cleanTrigger,
      tags: tagList.length ? tagList : [cleanTrigger.toLowerCase()],
      fileName: uniqueFileName,
      path: `/.ref-images/${uniqueFileName}`,
      createdAt: new Date().toISOString(),
      score: 0
    };

    this.store.push(item);
    this.tagIndex = this.buildTagIndex();
    return item;
  }

  makeUniqueFileName(fileName, excludedFileName = '') {
    let candidate = fileName;
    let counter = 1;

    while (candidate !== excludedFileName && fs.existsSync(path.join(this.baseDir, candidate))) {
      const parsed = path.parse(fileName);
      candidate = `${parsed.name}-${counter}${parsed.ext}`;
      counter += 1;
    }

    return candidate;
  }

  get(trigger) {
    const cleanTrigger = String(trigger || '').trim().toLowerCase();
    if (!cleanTrigger) return null;

    const normalized = this.normalizeTags(cleanTrigger);
    const exact = this.store.find((item) => item.trigger === cleanTrigger || item.tags.some((tag) => tag === cleanTrigger));
    if (exact) return exact;

    if (!normalized.length) return null;
    return this.store.find((item) => item.tags.some((tag) => normalized.includes(tag))) || null;
  }

  getByFileName(fileName) {
    const requestedName = String(fileName || '');
    const cleanFileName = path.basename(requestedName);
    if (!cleanFileName || cleanFileName !== requestedName) return null;
    return this.store.find((item) => item.fileName === cleanFileName) || null;
  }

  scoreMatch(itemTags, queryTags) {
    if (!Array.isArray(itemTags) || !itemTags.length || !Array.isArray(queryTags) || !queryTags.length) {
      return 0;
    }

    const searchable = new Set(itemTags.flatMap((tag) => {
      const clean = String(tag).toLowerCase().trim();
      return [clean, ...clean.split(/\s+/).filter(Boolean)];
    }));

    return queryTags.reduce((count, tag) => {
      const clean = String(tag).toLowerCase().trim();
      return searchable.has(clean) || clean.split(/\s+/).some((token) => searchable.has(token)) ? count + 1 : count;
    }, 0);
  }

  pickBestMatch(query) {
    const directMatch = this.matchPromptToTags(query);
    if (directMatch) {
      return directMatch;
    }

    const queryTags = this.normalizeTags(query || '');
    if (!this.store.length) return null;

    const scoredItems = this.store
      .map((item) => ({
        item,
        score: this.scoreMatch(item.tags || [], queryTags)
      }))
      .filter((entry) => entry.score > 0);

    if (!scoredItems.length) {
      return null;
    }

    const bestScore = Math.max(...scoredItems.map((entry) => entry.score));
    const winners = scoredItems.filter((entry) => entry.score === bestScore).map((entry) => entry.item);
    return winners[Math.floor(Math.random() * winners.length)] || null;
  }
}

module.exports = {
  ReferenceImageStore,
  DEFAULT_REFERENCE_TAGS,
  DEFAULT_SPECIFIC_REFERENCE_TAGS
};
