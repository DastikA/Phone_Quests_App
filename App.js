import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  FlatList, Switch, SafeAreaView, Alert 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  const [quest, setQuest] = useState('');
  const [points, setPoints] = useState('');
  const [quests, setQuests] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [totalPoints, setTotalPoints] = useState(0);

  useEffect(() => { loadData(); }, []);

  const saveData = async (updatedQuests) => {
    try {
      await AsyncStorage.setItem('@quests', JSON.stringify(updatedQuests));
    } catch (e) { console.error("Ошибка сохранения"); }
  };

  const loadData = async () => {
    try {
      const savedQuests = await AsyncStorage.getItem('@quests');
      if (savedQuests) {
        const parsed = JSON.parse(savedQuests);
        setQuests(parsed);
        calculatePoints(parsed);
      }
    } catch (e) { console.error("Ошибка загрузки"); }
  };

  const addQuest = () => {
    if (!quest || !points) return Alert.alert("Ошибка", "Заполни все поля");
    const newQuest = {
      id: Date.now().toString(),
      title: quest,
      reward: parseInt(points) || 0,
      completed: false,
      pinned: false,
      date: new Date().toISOString(),
    };
    const updated = [newQuest, ...quests].sort((a, b) => b.pinned - a.pinned);
    setQuests(updated);
    saveData(updated);
    setQuest('');
    setPoints('');
  };

  const deleteQuest = (id) => {
    Alert.alert("Удаление", "Удалить этот квест?", [
      { text: "Отмена", style: "cancel" },
      { text: "Удалить", onPress: () => {
        const updated = quests.filter(q => q.id !== id);
        setQuests(updated);
        saveData(updated);
        calculatePoints(updated);
      }, style: "destructive" }
    ]);
  };

  const toggleComplete = (id) => {
    const updated = quests.map(q => 
      q.id === id ? { ...q, completed: !q.completed, completedAt: !q.completed ? new Date().toISOString() : null } : q
    );
    setQuests(updated);
    saveData(updated);
    calculatePoints(updated);
  };

  const togglePin = (id) => {
    const updated = quests.map(q => q.id === id ? { ...q, pinned: !q.pinned } : q);
    const sorted = updated.sort((a, b) => b.pinned - a.pinned);
    setQuests(sorted);
    saveData(sorted);
  };

  const calculatePoints = (list) => {
    const total = list.filter(q => q.completed).reduce((sum, q) => sum + q.reward, 0);
    setTotalPoints(total);
  };

  const getLevel = () => {
    if (totalPoints < 500) return { lvl: 1, rank: "Новичок" };
    if (totalPoints < 1000) return { lvl: 2, rank: "Игрок" };
    if (totalPoints < 2000) return { lvl: 3, rank: "Опытный" };
    if (totalPoints < 5000) return { lvl: 4, rank: "Профи" };
    return { lvl: 5, rank: "Мастер квестов" };
  };

  // ИСПРАВЛЕННАЯ ФУНКЦИЯ (убрал разрыв строки в Alert)
  const resetStats = () => {
    Alert.alert(
      "Сброс", 
      "Удалить ВСЕ завершенные квесты за этот месяц?", 
      [
        { text: "Нет" },
        { text: "Да, сбросить", onPress: () => {
          const now = new Date();
          const filtered = quests.filter(q => {
            if (!q.completedAt) return true;
            const d = new Date(q.completedAt);
            return d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear();
          });
          setQuests(filtered);
          saveData(filtered);
          calculatePoints(filtered);
        }}
      ]
    );
  };

  const theme = isDarkMode ? darkStyles : lightStyles;
  const userLevel = getLevel();

  return (
    <SafeAreaView style={[styles.container, theme.container]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, theme.text]}>Lvl {userLevel.lvl}</Text>
          <Text style={styles.rankText}>{userLevel.rank}</Text>
        </View>
        <Switch value={isDarkMode} onValueChange={setIsDarkMode} thumbColor="#5865F2" />
      </View>

      <Text style={styles.scoreText}>{totalPoints} XP</Text>

      <View style={styles.inputContainer}>
        <TextInput style={[styles.input, theme.input]} placeholder="Название..." placeholderTextColor="#888" value={quest} onChangeText={setQuest} />
        <TextInput style={[styles.input, theme.input, { width: 70 }]} placeholder="XP" placeholderTextColor="#888" keyboardType="numeric" value={points} onChangeText={setPoints} />
        <TouchableOpacity style={styles.addButton} onPress={addQuest}>
          <Text style={styles.btnText}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <TouchableOpacity onPress={resetStats}>
          <Text style={{color: '#ff4444', fontWeight: 'bold'}}>Сбросить выполненные</Text>
        </TouchableOpacity>
      </View>

      <FlatList 
        data={quests}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.card, theme.card, item.pinned && styles.pinnedCard]}>
            <TouchableOpacity onPress={() => togglePin(item.id)} style={{marginRight: 10}}>
              <Text style={{fontSize: 18}}>{item.pinned ? "📌" : "📍"}</Text>
            </TouchableOpacity>
            
            <View style={{ flex: 1 }}>
              <Text style={[theme.text, item.completed && styles.doneText]}>{item.title}</Text>
              <Text style={styles.rewardText}>+{item.reward} XP</Text>
            </View>

            <TouchableOpacity onPress={() => deleteQuest(item.id)} style={{marginRight: 15, padding: 5}}>
              <Text style={{fontSize: 16}}>🗑️</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => toggleComplete(item.id)} 
              style={[styles.checkBtn, item.completed && {backgroundColor: '#43b581'}]}
            >
              <Text style={styles.btnText}>{item.completed ? "✓" : ""}</Text>
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  title: { fontSize: 32, fontWeight: '900' },
  rankText: { color: '#5865F2', fontWeight: 'bold', marginTop: -5 },
  scoreText: { fontSize: 40, fontWeight: 'bold', color: '#ffd700', marginVertical: 20, textAlign: 'center' },
  inputContainer: { flexDirection: 'row', marginBottom: 15 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, padding: 12, marginRight: 8 },
  addButton: { backgroundColor: '#5865F2', paddingHorizontal: 20, borderRadius: 10, justifyContent: 'center' },
  btnText: { color: 'white', fontWeight: 'bold', fontSize: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 15 },
  card: { flexDirection: 'row', padding: 16, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  rewardText: { color: '#ffd700', fontSize: 12, fontWeight: 'bold' },
  doneText: { textDecorationLine: 'line-through', opacity: 0.4 },
  pinnedCard: { borderWidth: 1, borderColor: '#ffd700' },
  checkBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#43b581', justifyContent: 'center', alignItems: 'center' }
});

const lightStyles = {
  container: { backgroundColor: '#f9f9f9' },
  text: { color: '#1a1a1a' },
  input: { backgroundColor: '#fff', borderColor: '#ddd', color: '#000' },
  card: { backgroundColor: '#fff', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 }
};

const darkStyles = {
  container: { backgroundColor: '#0f0f0f' },
  text: { color: '#fff' },
  input: { backgroundColor: '#1a1a1a', borderColor: '#333', color: '#fff' },
  card: { backgroundColor: '#1a1a1a' }
};