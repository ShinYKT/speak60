import { VocabularyWord, VocabularyList } from '@/types/dictionary';

const STORAGE_KEY = 'speak60_vocabulary';
const LISTS_KEY = 'speak60_vocabulary_lists';

export class VocabularyStorage {
  private static instance: VocabularyStorage;
  
  private constructor() {}
  
  static getInstance(): VocabularyStorage {
    if (!VocabularyStorage.instance) {
      VocabularyStorage.instance = new VocabularyStorage();
    }
    return VocabularyStorage.instance;
  }
  
  // Word Management
  getWords(): VocabularyWord[] {
    if (typeof window === 'undefined') return [];
    
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    try {
      const words = JSON.parse(stored);
      return words.map((w: any) => ({
        ...w,
        addedAt: new Date(w.addedAt),
        lastReviewed: w.lastReviewed ? new Date(w.lastReviewed) : undefined
      }));
    } catch {
      return [];
    }
  }
  
  addWord(word: Omit<VocabularyWord, 'id' | 'addedAt' | 'reviewCount' | 'mastered'>): VocabularyWord {
    const words = this.getWords();
    
    // Check if word already exists
    const existing = words.find(w => w.word.toLowerCase() === word.word.toLowerCase());
    if (existing) {
      throw new Error(`Word "${word.word}" already exists in your vocabulary`);
    }
    
    const newWord: VocabularyWord = {
      ...word,
      id: `word_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      addedAt: new Date(),
      reviewCount: 0,
      mastered: false
    };
    
    words.push(newWord);
    this.saveWords(words);
    
    return newWord;
  }
  
  updateWord(id: string, updates: Partial<VocabularyWord>): VocabularyWord | null {
    const words = this.getWords();
    const index = words.findIndex(w => w.id === id);
    
    if (index === -1) return null;
    
    words[index] = {
      ...words[index],
      ...updates,
      id: words[index].id // Ensure ID doesn't change
    };
    
    this.saveWords(words);
    return words[index];
  }
  
  deleteWord(id: string): boolean {
    const words = this.getWords();
    const filtered = words.filter(w => w.id !== id);
    
    if (filtered.length === words.length) return false;
    
    this.saveWords(filtered);
    return true;
  }
  
  markAsReviewed(id: string): VocabularyWord | null {
    const words = this.getWords();
    const word = words.find(w => w.id === id);
    
    if (!word) return null;
    
    return this.updateWord(id, {
      lastReviewed: new Date(),
      reviewCount: word.reviewCount + 1,
      mastered: word.reviewCount >= 4 // Master after 5 reviews
    });
  }
  
  searchWords(query: string): VocabularyWord[] {
    const words = this.getWords();
    const lowerQuery = query.toLowerCase();
    
    return words.filter(w => 
      w.word.toLowerCase().includes(lowerQuery) ||
      w.definition.toLowerCase().includes(lowerQuery) ||
      w.example?.toLowerCase().includes(lowerQuery)
    );
  }
  
  getWordsByStatus(mastered: boolean): VocabularyWord[] {
    return this.getWords().filter(w => w.mastered === mastered);
  }
  
  getRecentWords(limit: number = 10): VocabularyWord[] {
    return this.getWords()
      .sort((a, b) => b.addedAt.getTime() - a.addedAt.getTime())
      .slice(0, limit);
  }
  
  // List Management
  getLists(): VocabularyList[] {
    if (typeof window === 'undefined') return [];
    
    const stored = localStorage.getItem(LISTS_KEY);
    if (!stored) return [];
    
    try {
      const lists = JSON.parse(stored);
      return lists.map((l: any) => ({
        ...l,
        createdAt: new Date(l.createdAt),
        updatedAt: new Date(l.updatedAt),
        words: l.words.map((w: any) => ({
          ...w,
          addedAt: new Date(w.addedAt),
          lastReviewed: w.lastReviewed ? new Date(w.lastReviewed) : undefined
        }))
      }));
    } catch {
      return [];
    }
  }
  
  createList(name: string, description?: string): VocabularyList {
    const lists = this.getLists();
    
    if (lists.find(l => l.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`List "${name}" already exists`);
    }
    
    const newList: VocabularyList = {
      id: `list_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      words: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    lists.push(newList);
    this.saveLists(lists);
    
    return newList;
  }
  
  addWordToList(listId: string, wordId: string): VocabularyList | null {
    const lists = this.getLists();
    const words = this.getWords();
    
    const list = lists.find(l => l.id === listId);
    const word = words.find(w => w.id === wordId);
    
    if (!list || !word) return null;
    
    // Check if word already in list
    if (list.words.find(w => w.id === wordId)) {
      throw new Error(`Word "${word.word}" is already in this list`);
    }
    
    list.words.push(word);
    list.updatedAt = new Date();
    
    this.saveLists(lists);
    return list;
  }
  
  removeWordFromList(listId: string, wordId: string): VocabularyList | null {
    const lists = this.getLists();
    const list = lists.find(l => l.id === listId);
    
    if (!list) return null;
    
    list.words = list.words.filter(w => w.id !== wordId);
    list.updatedAt = new Date();
    
    this.saveLists(lists);
    return list;
  }
  
  deleteList(id: string): boolean {
    const lists = this.getLists();
    const filtered = lists.filter(l => l.id !== id);
    
    if (filtered.length === lists.length) return false;
    
    this.saveLists(filtered);
    return true;
  }
  
  // Statistics
  getStatistics() {
    const words = this.getWords();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const wordsAddedToday = words.filter(w => {
      const addedDate = new Date(w.addedAt);
      addedDate.setHours(0, 0, 0, 0);
      return addedDate.getTime() === today.getTime();
    });
    
    const wordsReviewedToday = words.filter(w => {
      if (!w.lastReviewed) return false;
      const reviewDate = new Date(w.lastReviewed);
      reviewDate.setHours(0, 0, 0, 0);
      return reviewDate.getTime() === today.getTime();
    });
    
    return {
      totalWords: words.length,
      masteredWords: words.filter(w => w.mastered).length,
      wordsAddedToday: wordsAddedToday.length,
      wordsReviewedToday: wordsReviewedToday.length,
      totalReviews: words.reduce((sum, w) => sum + w.reviewCount, 0),
      averageReviewsPerWord: words.length > 0 
        ? (words.reduce((sum, w) => sum + w.reviewCount, 0) / words.length).toFixed(1)
        : '0'
    };
  }
  
  // Private methods
  private saveWords(words: VocabularyWord[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  }
  
  private saveLists(lists: VocabularyList[]): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(LISTS_KEY, JSON.stringify(lists));
  }
  
  // Export/Import
  exportData(): string {
    return JSON.stringify({
      words: this.getWords(),
      lists: this.getLists(),
      exportedAt: new Date().toISOString()
    }, null, 2);
  }
  
  importData(jsonString: string): { wordsImported: number; listsImported: number } {
    try {
      const data = JSON.parse(jsonString);
      
      if (!data.words || !Array.isArray(data.words)) {
        throw new Error('Invalid import data format');
      }
      
      // Merge words (avoid duplicates)
      const existingWords = this.getWords();
      const existingWordNames = new Set(existingWords.map(w => w.word.toLowerCase()));
      
      let wordsImported = 0;
      data.words.forEach((word: any) => {
        if (!existingWordNames.has(word.word.toLowerCase())) {
          existingWords.push({
            ...word,
            addedAt: new Date(word.addedAt),
            lastReviewed: word.lastReviewed ? new Date(word.lastReviewed) : undefined
          });
          wordsImported++;
        }
      });
      
      this.saveWords(existingWords);
      
      // Import lists if present
      let listsImported = 0;
      if (data.lists && Array.isArray(data.lists)) {
        const existingLists = this.getLists();
        const existingListNames = new Set(existingLists.map(l => l.name.toLowerCase()));
        
        data.lists.forEach((list: any) => {
          if (!existingListNames.has(list.name.toLowerCase())) {
            existingLists.push({
              ...list,
              createdAt: new Date(list.createdAt),
              updatedAt: new Date(list.updatedAt)
            });
            listsImported++;
          }
        });
        
        this.saveLists(existingLists);
      }
      
      return { wordsImported, listsImported };
    } catch (error) {
      throw new Error(`Failed to import data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const vocabularyStorage = VocabularyStorage.getInstance();