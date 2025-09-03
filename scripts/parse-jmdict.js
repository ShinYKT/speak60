const fs = require('fs');
const path = require('path');
const { XMLParser } = require('fast-xml-parser');

const jmdictPath = path.join(__dirname, '../data/JMdict_e');
const outputPath = path.join(__dirname, '../data/jmdict-eng-ja.json');

console.log('Starting JMdict parsing process...');
console.log(`Input file: ${jmdictPath}`);
console.log(`Output file: ${outputPath}`);

try {
  const xmlData = fs.readFileSync(jmdictPath, 'utf8');
  console.log('Successfully read JMdict XML file.');

  const options = {
    ignoreAttributes: false,
    attributeNamePrefix: '',
    textNodeName: '_',
    parseAttributeValue: true,
    trimValues: true,
    isArray: (name, jpath, isLeafNode, isAttribute) => {
        return ['k_ele', 'r_ele', 'sense', 'gloss', 'pos'].includes(name);
    }
  };

  const parser = new XMLParser(options);
  const jsonObj = parser.parse(xmlData);
  console.log('Successfully parsed XML to JSON object.');

  const entries = jsonObj.JMdict.entry;
  const dictionary = {};

  console.log(`Processing ${entries.length} entries...`);

  for (const entry of entries) {
    const englishHeadings = new Set();

    // Extract kanji spellings (often includes common English words)
    if (entry.k_ele) {
        entry.k_ele.forEach(k => {
            if (k.keb && /^[a-zA-Z0-9\-']{1,60}$/.test(k.keb)) {
                englishHeadings.add(k.keb.toLowerCase());
            }
        });
    }
    
    // Extract readings (covers katakana words and other readings)
    if (entry.r_ele) {
        entry.r_ele.forEach(r => {
            if (r.reb && /^[a-zA-Z0-9\-']{1,60}$/.test(r.reb)) {
                // Only add if it's a general reading, not restricted to specific kanji
                if (!r.re_restr || r.re_restr.length === 0) {
                    englishHeadings.add(r.reb.toLowerCase());
                }
            }
        });
    }

    if (englishHeadings.size === 0 || !entry.sense) continue;

    const meanings = entry.sense.flatMap(s => {
        if (!s.gloss) return [];
        
        const glosses = s.gloss
            .filter(g => g.lang === 'eng' && g._)
            .map(g => g._);
        
        if (glosses.length === 0) return [];

        const pos = s.pos ? s.pos.map(p => p.toString().replace(/&/g, '').replace(/;/g, '').trim()).filter(p => p) : [];
        
        return glosses.map(gloss => ({
            pos: pos,
            gloss: gloss
        }));

    }).filter(m => m.gloss);

    if (meanings.length > 0) {
        englishHeadings.forEach(heading => {
            if (!dictionary[heading]) {
                dictionary[heading] = [];
            }
            dictionary[heading].push(...meanings);
        });
    }
  }
  
  const finalData = {};
  for (const word in dictionary) {
      const meanings = dictionary[word];
      const groupedMeanings = {};
      for (const meaning of meanings) {
          const gloss = meaning.gloss;
          if (!groupedMeanings[gloss]) {
              groupedMeanings[gloss] = new Set();
          }
          for (const pos of meaning.pos) {
              if (pos) groupedMeanings[gloss].add(pos);
          }
      }
      finalData[word] = Object.entries(groupedMeanings).map(([gloss, posSet]) => ({
          gloss,
          pos: Array.from(posSet)
      }));
  }

  console.log(`Processed ${Object.keys(finalData).length} unique English words.`);

  fs.writeFileSync(outputPath, JSON.stringify(finalData, null, 2));
  console.log('Successfully created jmdict-eng-ja.json');

} catch (error) {
  console.error('An error occurred during the parsing process:', error);
}