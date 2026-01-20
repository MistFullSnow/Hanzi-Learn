// GOOGLE APPS SCRIPT CODE
// Deploy this as a Web App with access set to "Anyone"

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const path = e ? e.parameter.path : null;
  const method = e ? (e.parameter.method || 'GET') : 'GET';
  
  // CORS / Output Headers
  const output = (data) => {
    return ContentService.createTextOutput(JSON.stringify(data))
      .setMimeType(ContentService.MimeType.JSON);
  };

  let result = {};
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    
    if (path === 'init') {
      setupSheets(ss);
      result = { success: true, message: "Sheets initialized" };
    } else if (path === 'seed') {
      // You can run this via API or manually in the editor
      result = seedDatabase(ss);
    } else if (path === 'characters') {
      result = getData(ss, 'hanzi');
    } else if (path === 'decks') {
      result = getData(ss, 'decks');
    } else if (path === 'sync_progress' && method === 'POST') {
      let data = null;
      try {
        data = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        return output({ error: "Invalid JSON body" });
      }
      
      if (data) {
        updateProgress(ss, data);
        result = { success: true };
      } else {
        result = { error: "No data provided" };
      }
    } else {
      result = { error: "Unknown endpoint or missing path" };
    }
  } catch (err) {
    result = { error: err.toString(), stack: err.stack };
  }

  return output(result);
}

function setupSheets(ss) {
  // Handle manual execution where ss might not be passed
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();

  const required = ['hanzi', 'decks', 'user_progress'];
  required.forEach(name => {
    if (!ss.getSheetByName(name)) {
      ss.insertSheet(name);
      const sheet = ss.getSheetByName(name);
      if (name === 'user_progress') {
        sheet.appendRow(['hanzi', 'ease', 'interval', 'repetitions', 'lapses', 'last_review', 'next_review', 'status']);
      } else if (name === 'decks') {
        sheet.appendRow(['id', 'name', 'description', 'cards', 'isSystem']);
      } else if (name === 'hanzi') {
        sheet.appendRow(['char', 'pinyin', 'meaning', 'level', 'strokes']);
      }
    }
  });
}

function seedDatabase(ss) {
  // Handle manual execution where ss might not be passed
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();

  setupSheets(ss);
  
  // HSK 3.0 Levels 1-9
  const levels = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  // Using the drkameleon source
  const baseUrl = 'https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/wordlists/inclusive/new/';
  
  let totalAdded = 0;
  const uniqueMap = new Map();
  const deckMap = {}; 
  
  // 1. Fetch Vocabulary for all levels
  for (let lvl of levels) {
    try {
      const url = baseUrl + lvl + '.json';
      const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
      if (response.getResponseCode() !== 200) {
        Logger.log("Failed to fetch level " + lvl);
        continue;
      }
      
      const json = JSON.parse(response.getContentText());
      // The drkameleon list is usually an array of objects directly, or { words: [...] }
      let words = Array.isArray(json) ? json : (json.words || []);
      
      deckMap[lvl] = [];

      words.forEach(entry => {
        // Handle variations in field names
        const word = entry.simplified || entry.hanzi;
        if (!word) return;
        
        // Add single chars to deck
        const chars = word.split('');
        chars.forEach(char => {
          if (!deckMap[lvl].includes(char)) {
             deckMap[lvl].push(char);
          }

          if (!uniqueMap.has(char)) {
             let pinyin = entry.pinyin || "";
             
             // Normalize meanings from various JSON fields
             let meaning = "";
             if (Array.isArray(entry.translations)) meaning = entry.translations.join("; ");
             else if (Array.isArray(entry.meanings)) meaning = entry.meanings.join("; ");
             else if (Array.isArray(entry.definitions)) meaning = entry.definitions.join("; ");
             else if (entry.definition) meaning = entry.definition;
             else if (entry.english) meaning = entry.english;
             
             uniqueMap.set(char, {
               char: char,
               pinyin: pinyin,
               meaning: meaning,
               level: lvl
             });
          }
        });
      });
    } catch (e) {
      Logger.log("Error processing level " + lvl + ": " + e);
    }
  }

  // 2. Filter existing characters to avoid duplicates
  const hanziSheet = ss.getSheetByName('hanzi');
  const existingData = hanziSheet.getDataRange().getValues();
  const existingChars = new Set();
  if (existingData.length > 1) {
    for (let i = 1; i < existingData.length; i++) {
      existingChars.add(existingData[i][0]);
    }
  }

  const allChars = Array.from(uniqueMap.values());
  const charsToAdd = allChars.filter(c => !existingChars.has(c.char));

  // 3. Batch Fetch Strokes
  // NOTE: We cap this to avoid script timeouts. 
  // It will fetch 50 strokes per run. Run multiple times if you want more strokes, 
  // or just let the app handle missing strokes gracefully (it draws outlines if no strokes).
  const SAFE_LIMIT = 50; 
  const batch = charsToAdd.slice(0, SAFE_LIMIT);
  
  const rows = [];
  
  if (batch.length > 0) {
      const requests = batch.map(item => ({
        url: 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/' + encodeURIComponent(item.char) + '.json',
        muteHttpExceptions: true
      }));
      
      const responses = UrlFetchApp.fetchAll(requests);
      
      responses.forEach((res, idx) => {
        const item = batch[idx];
        let strokes = "[]";
        if (res.getResponseCode() === 200) {
           try {
             const json = JSON.parse(res.getContentText());
             strokes = JSON.stringify(json.strokes || []);
           } catch(e) {}
        }
        rows.push([item.char, item.pinyin, item.meaning, item.level, strokes]);
      });
  }

  // Add the remaining characters without strokes to ensure deck completeness
  const remaining = charsToAdd.slice(SAFE_LIMIT);
  remaining.forEach(item => {
      rows.push([item.char, item.pinyin, item.meaning, item.level, "[]"]);
  });

  if (rows.length > 0) {
    const CHUNK = 500;
    for(let i=0; i<rows.length; i+=CHUNK) {
        const slice = rows.slice(i, i+CHUNK);
        hanziSheet.getRange(hanziSheet.getLastRow() + 1, 1, slice.length, 5).setValues(slice);
    }
    totalAdded = rows.length;
  }

  // 4. Update Decks
  levels.forEach(lvl => {
     if (deckMap[lvl] && deckMap[lvl].length > 0) {
       updateDeck(ss, 'hsk' + lvl, 'HSK ' + lvl, 'New HSK Level ' + lvl + ' Vocabulary', deckMap[lvl]);
     }
  });

  Logger.log(`Finished. Added ${totalAdded} new characters.`);

  return { 
    success: true, 
    characters_added: totalAdded, 
    deck_size: Object.keys(deckMap).length,
    message: `Database updated. Added ${totalAdded} new characters.`
  };
}

function updateDeck(ss, id, name, description, cardsArray) {
  const deckSheet = ss.getSheetByName('decks');
  const data = deckSheet.getDataRange().getValues();
  let rowIdx = -1;
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] == id) { 
      rowIdx = i + 1;
      break;
    }
  }
  
  const cardsStr = cardsArray.join(',');
  
  if (rowIdx > 0) {
    deckSheet.getRange(rowIdx, 4).setValue(cardsStr);
  } else {
    deckSheet.appendRow([id, name, description, cardsStr, true]);
  }
}

function getData(ss, sheetName) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const range = sheet.getDataRange();
  const values = range.getValues();
  if (values.length <= 1) return [];

  const headers = values[0];
  const data = [];
  
  for (let i = 1; i < values.length; i++) {
    let obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = values[i][j];
    }
    data.push(obj);
  }
  return data;
}

function updateProgress(ss, data) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('user_progress');
  const existingRange = sheet.getDataRange();
  const existingValues = existingRange.getValues();
  
  const rowMap = new Map();
  // Map Hanzi to Row Index
  for (let i = 1; i < existingValues.length; i++) {
    rowMap.set(existingValues[i][0], i + 1);
  }
  
  const rowsToAdd = [];
  const inputList = Array.isArray(data) ? data : [data];
  
  inputList.forEach(row => {
    if (!row.hanzi) return;

    const status = getStatusString(row.ease, row.interval);
    const rowData = [
        row.hanzi, 
        row.ease, 
        row.interval, 
        row.repetitions, 
        row.lapses || 0, 
        row.lastReview, 
        row.dueDate,
        status
    ];

    if (rowMap.has(row.hanzi)) {
      const rIdx = rowMap.get(row.hanzi);
      sheet.getRange(rIdx, 1, 1, 8).setValues([rowData]);
    } else {
      rowsToAdd.push(rowData);
    }
  });
  
  if (rowsToAdd.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, 8).setValues(rowsToAdd);
  }
}

function getStatusString(ease, interval) {
   if (interval > 20) return "Mastered";
   if (interval > 3) return "Learned";
   if (interval > 0) return "Reviewing";
   return "Learning";
}