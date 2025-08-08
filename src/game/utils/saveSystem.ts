import { TreeCustomizationOptions } from '../components/TreeCustomization';

interface GameState {
    coins: number;
    level: number;
    branchLevel?: number;
    leafLevel?: number;
    rootLevel?: number;
    treeCustomization: TreeCustomizationOptions;
    lastSaved: number;
    walletAddress?: string; // Add wallet address to track ownership
}

// Generate storage keys based on wallet address
const getStorageKeys = (walletAddress: string) => {
    // Sanitize wallet address for use as storage key
    const sanitizedAddress = walletAddress.replace(/[^a-zA-Z0-9]/g, '_');
    return {
        saveKey: `moneyTree_saveData_${sanitizedAddress}`,
        backupKey: `moneyTree_backupSaveData_${sanitizedAddress}`,
        legacyKey: 'moneyTree_saveData', // For backward compatibility
        legacyBackupKey: 'moneyTree_backupSaveData'
    };
};

export const saveGame = (state: GameState, walletAddress?: string): void => {
    try {
        // If no wallet address provided, use legacy storage (for backward compatibility)
        if (!walletAddress) {
            console.warn('No wallet address provided, using legacy storage');
            const saveData = JSON.stringify({
                ...state,
                lastSaved: Date.now()
            });
            localStorage.setItem('moneyTree_saveData', saveData);
            sessionStorage.setItem('moneyTree_saveData', saveData);
            localStorage.setItem('moneyTree_backupSaveData', saveData);
            return;
        }

        // Stringify the state with the current timestamp and wallet address
        const saveData = JSON.stringify({
            ...state,
            walletAddress,
            lastSaved: Date.now()
        });

        const keys = getStorageKeys(walletAddress);

        // Save to both localStorage and sessionStorage for redundancy
        localStorage.setItem(keys.saveKey, saveData);
        sessionStorage.setItem(keys.saveKey, saveData);

        // Keep one backup in localStorage
        localStorage.setItem(keys.backupKey, saveData);

        console.log(`Game saved for wallet: ${walletAddress}`, {
            coins: state.coins,
            level: state.level,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Failed to save game state:', error);
    }
};

export const loadGame = (walletAddress?: string): GameState | null => {
    try {
        // If no wallet address provided, try legacy storage first
        if (!walletAddress) {
            console.warn('No wallet address provided, trying legacy storage');
            const legacyKeys = {
                saveKey: 'moneyTree_saveData',
                backupKey: 'moneyTree_backupSaveData'
            };
            
            const localData = localStorage.getItem(legacyKeys.saveKey);
            const sessionData = sessionStorage.getItem(legacyKeys.saveKey);
            const backupData = localStorage.getItem(legacyKeys.backupKey);

            const saves = [localData, sessionData, backupData]
                .filter(Boolean)
                .map(data => {
                    try {
                        return JSON.parse(data!);
                    } catch {
                        return null;
                    }
                })
                .filter(Boolean);

            if (saves.length === 0) {
                return null;
            }

            return saves.reduce((latest, current) => {
                return !latest || current.lastSaved > latest.lastSaved ? current : latest;
            });
        }

        // Load wallet-specific save data
        const keys = getStorageKeys(walletAddress);
        
        // Try to load from different storage locations
        const localData = localStorage.getItem(keys.saveKey);
        const sessionData = sessionStorage.getItem(keys.saveKey);
        const backupData = localStorage.getItem(keys.backupKey);

        // Parse all available saves and get their timestamps
        const saves = [localData, sessionData, backupData]
            .filter(Boolean)
            .map(data => {
                try {
                    const parsed = JSON.parse(data!);
                    // Verify this save belongs to the current wallet
                    if (parsed.walletAddress && parsed.walletAddress !== walletAddress) {
                        console.warn('Save data wallet address mismatch, skipping');
                        return null;
                    }
                    return parsed;
                } catch {
                    return null;
                }
            })
            .filter(Boolean);

        if (saves.length === 0) {
            console.log(`No save data found for wallet: ${walletAddress}`);
            return null;
        }

        // Return the most recent save based on lastSaved timestamp
        const mostRecent = saves.reduce((latest, current) => {
            return !latest || current.lastSaved > latest.lastSaved ? current : latest;
        });

        console.log(`Game loaded for wallet: ${walletAddress}`, {
            coins: mostRecent.coins,
            level: mostRecent.level,
            timestamp: new Date(mostRecent.lastSaved).toISOString()
        });
        return mostRecent;
    } catch (error) {
        console.error('Failed to load game state:', error);
        return null;
    }
};

export const clearSaveData = (walletAddress?: string): void => {
    try {
        if (!walletAddress) {
            // Clear legacy storage
            localStorage.removeItem('moneyTree_saveData');
            sessionStorage.removeItem('moneyTree_saveData');
            localStorage.removeItem('moneyTree_backupSaveData');
            return;
        }

        const keys = getStorageKeys(walletAddress);
        localStorage.removeItem(keys.saveKey);
        sessionStorage.removeItem(keys.saveKey);
        localStorage.removeItem(keys.backupKey);
        
        console.log(`Save data cleared for wallet: ${walletAddress}`);
    } catch (error) {
        console.error('Failed to clear save data:', error);
    }
};

// Helper function to migrate legacy save data to wallet-specific storage
export const migrateLegacySaveData = (walletAddress: string): boolean => {
    try {
        const legacyData = localStorage.getItem('moneyTree_saveData');
        if (!legacyData) {
            return false; // No legacy data to migrate
        }

        const parsed = JSON.parse(legacyData);
        if (parsed.walletAddress) {
            return false; // Already migrated
        }

        // Migrate legacy data to wallet-specific storage
        const migratedState: GameState = {
            ...parsed,
            walletAddress
        };

        saveGame(migratedState, walletAddress);
        
        // Clear legacy data after successful migration
        localStorage.removeItem('moneyTree_saveData');
        sessionStorage.removeItem('moneyTree_saveData');
        localStorage.removeItem('moneyTree_backupSaveData');
        
        console.log(`Legacy save data migrated to wallet: ${walletAddress}`);
        return true;
    } catch (error) {
        console.error('Failed to migrate legacy save data:', error);
        return false;
    }
}; 