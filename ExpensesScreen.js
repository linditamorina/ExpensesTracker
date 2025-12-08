import React, { useState, useMemo } from 'react';
import { 
  View, Text, FlatList, StyleSheet, TouchableOpacity, 
  TextInput, Alert, Keyboard, KeyboardAvoidingView, Platform,
  Modal, ScrollView 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler'; 

import { useExpenses } from './ExpenseContext';
import { useTheme } from './ThemeContext'; 


const CATEGORIES = [
  { label: '🍔 Ushqim', value: 'Food' },
  { label: '🥤 Pije', value: 'Drinks' },      
  { label: '🚌 Transport', value: 'Transport' },
  { label: '🎬 Argëtim', value: 'Entertainment' },
  { label: '🛍️ Shopping', value: 'Shopping' },
  { label: '💡 Fatura', value: 'Bills' },
  { label: '📦 Të ndryshme', value: 'Të ndryshme' },
];

const FILTER_CATEGORIES = [
  { label: 'Të Gjitha', value: 'All' },
  ...CATEGORIES
];

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('sq-AL', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(amount);
};

// ... Komponenti ExpenseItem mbetet i njëjtë ...
const ExpenseItem = React.memo(({ item, colors, dynamicStyles, startEdit, confirmDelete }) => {
    
    const categoryLabel = CATEGORIES.find(c => c.value === item.category)?.label || item.category;
    const avatar = categoryLabel.split(' ')[0]; 
    const categoryColor = colors.categoryColors[item.category] || colors.categoryColors['Të ndryshme'];

    const renderRightActions = () => {
      return (
        <TouchableOpacity 
            style={dynamicStyles.deleteBox} 
            onPress={() => confirmDelete(item.id)}
            activeOpacity={0.7}
        >
          <Ionicons name="trash-bin-outline" size={30} color="white" />
          <Text style={dynamicStyles.deleteText}>Fshije</Text>
        </TouchableOpacity>
      );
    };

    return (
        <Swipeable renderRightActions={renderRightActions} rightThreshold={-50}>
            <View style={[dynamicStyles.itemContainer, { backgroundColor: colors.cardBackground, borderLeftColor: categoryColor }]}>
                
                <View style={[dynamicStyles.iconBox, {backgroundColor: categoryColor + '20'}]}> 
                    <Text style={{fontSize: 22}}>{avatar}</Text>
                </View>
                
                <View style={dynamicStyles.infoContainer}>
                    <Text style={[dynamicStyles.itemTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[dynamicStyles.itemCategory, { color: categoryColor }]}>{categoryLabel.split(' ').slice(1).join(' ')}</Text> 
                </View>
                
                <View style={dynamicStyles.rightSection}>
                    <Text style={[dynamicStyles.itemAmount, { color: colors.danger }]}>{formatCurrency(item.amount)}</Text>
                    <View style={dynamicStyles.actionsRow}>
                        <TouchableOpacity onPress={() => startEdit(item)} style={dynamicStyles.actionBtn}>
                            <Ionicons name="pencil" size={18} color={colors.secondaryText} />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Swipeable>
    );
});
// ...


const ExpensesScreen = () => {
  const { expenses, deleteExpense, addExpense, updateExpense } = useExpenses();
  const { mode, colors, toggleTheme } = useTheme(); 

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [editingId, setEditingId] = useState(null);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false); 
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFormVisible, setIsFormVisible] = useState(false); 


  // LOGJIKA PËR GRAFIKUN: LLOGARITJA E TOTALIT DHE PËRQINDJES PËR KATEGORI
  const { categoryTotals, grandTotal } = useMemo(() => {
    const totals = expenses.reduce((acc, expense) => {
        const categoryKey = expense.category;
        acc[categoryKey] = (acc[categoryKey] || 0) + expense.amount;
        return acc;
    }, {});

    const total = Object.values(totals).reduce((sum, amount) => sum + amount, 0);

    // Sortojmë kategoritë sipas shumës (descending)
    const sortedTotals = Object.entries(totals)
        .sort(([, a], [, b]) => b - a)
        .reduce((acc, [key, value]) => {
            acc[key] = value;
            return acc;
        }, {});

    return { categoryTotals: sortedTotals, grandTotal: total };
  }, [expenses]);

  // PËRGATITJA E TË DHËNAVE TË GRAFIKUT
  const chartData = useMemo(() => {
      if (grandTotal === 0) return [];

      return Object.entries(categoryTotals).map(([categoryValue, amount]) => {
          const percentage = (amount / grandTotal) * 100;
          const categoryInfo = CATEGORIES.find(c => c.value === categoryValue) || { label: '📦 Të ndryshme', value: 'Të ndryshme' };
          
          return {
              categoryValue,
              label: categoryInfo.label,
              amount,
              percentage: percentage.toFixed(1),
              color: colors.categoryColors[categoryValue] || colors.categoryColors['Të ndryshme'],
          };
      });
  }, [categoryTotals, grandTotal, colors.categoryColors]);

  // LOGJIKA PËR FILTRIMIN
  const filteredExpenses = useMemo(() => {
    if (selectedCategory === 'All') {
        return expenses;
    }
    return expenses.filter(expense => expense.category === selectedCategory);
  }, [expenses, selectedCategory]);

  const totalExpenses = useMemo(() => {
    return filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  }, [filteredExpenses]);
  
  // ... funksionet handleSubmit, startEdit, toggleForm etj. mbeten të njëjta ...
  const toggleForm = () => {
      if (isFormVisible && editingId) {
          setEditingId(null); 
          setTitle(''); 
          setAmount(''); 
          setCategory('Food');
      }
      setIsFormVisible(prev => !prev);
  }

  const handleSubmit = () => {
    if (!title.trim() || !amount.trim()) {
      Alert.alert('Mungojnë të dhënat', 'Ju lutem shkruani titullin dhe shumën.');
      return;
    }

    const expenseData = { title, amount: parseFloat(amount), category };
    if (editingId) {
      updateExpense(editingId, expenseData);
      setEditingId(null);
    } else {
      addExpense(expenseData);
    }
    setTitle('');
    setAmount('');
    setCategory('Food');
    setIsFormVisible(false); // Mbyll formën pas dorëzimit
    Keyboard.dismiss();
  };

  const startEdit = (item) => {
    setTitle(item.title);
    setAmount(item.amount.toString());
    setCategory(item.category);
    setEditingId(item.id);
    setIsFormVisible(true); // Hap formën kur fillon editimi
  };
  // ...

  const confirmDelete = (id) => {
    Alert.alert("Konfirmim", "A jeni i sigurt që doni ta fshini?", [
        { text: "Jo", style: "cancel" },
        { text: "Po, Fshije", style: "destructive", onPress: () => deleteExpense(id) }
    ]);
  };
  
  const handleCategorySelect = (value) => {
    setCategory(value);
    setIsCategoryModalVisible(false);
  };


  const renderExpenseItem = ({ item }) => (
    <ExpenseItem 
        item={item} 
        colors={colors} 
        dynamicStyles={dynamicStyles} 
        startEdit={startEdit} 
        confirmDelete={confirmDelete}
    />
  );
  
  const dynamicStyles = createDynamicStyles(colors);
  
  const selectedCategoryLabel = CATEGORIES.find(c => c.value === category)?.label || 'Zgjidh Kategori';

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[dynamicStyles.screen, { backgroundColor: colors.background }]}
    >
        {/* --- MODAL (Mbetet i njëjtë) --- */}
        <Modal
            animationType="slide"
            transparent={true}
            visible={isCategoryModalVisible}
            onRequestClose={() => setIsCategoryModalVisible(false)}
        >
             {/* ... Modal Content ... */}
            <TouchableOpacity 
                style={dynamicStyles.modalOverlay}
                activeOpacity={1}
                onPress={() => setIsCategoryModalVisible(false)} 
            >
                <View style={[dynamicStyles.modalContent, { backgroundColor: colors.cardBackground }]}>
                    <Text style={[dynamicStyles.modalTitle, { color: colors.text }]}>Zgjidh Kategorinë</Text>
                    
                    <ScrollView style={dynamicStyles.modalList}>
                        {CATEGORIES.map((cat) => (
                            <TouchableOpacity
                                key={cat.value}
                                onPress={() => handleCategorySelect(cat.value)}
                                style={[
                                    dynamicStyles.modalItem, 
                                    { borderBottomColor: colors.borderColor },
                                    cat.value === category && dynamicStyles.modalItemSelected 
                                ]}
                            >
                                <Text style={[dynamicStyles.modalItemText, { color: colors.text }]}>
                                    {cat.label}
                                </Text>
                                {cat.value === category && (
                                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                                )}
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                    
                    <TouchableOpacity onPress={() => setIsCategoryModalVisible(false)} style={[dynamicStyles.modalCloseBtn, {backgroundColor: colors.primary}]}>
                        <Text style={dynamicStyles.submitButtonText}>Mbyll</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>


      <View style={dynamicStyles.headerContainer}>
        <Text style={[dynamicStyles.headerTitle, { color: colors.text }]}>Expense Tracker 🚀</Text>
        
        {/* Butoni i Temës */}
        <TouchableOpacity onPress={toggleTheme} style={dynamicStyles.themeToggle}>
             <Ionicons 
                name={mode === 'dark' ? "sunny-outline" : "moon-outline"} 
                size={24} 
                color={mode === 'dark' ? colors.primary : colors.secondaryText} 
            />
        </TouchableOpacity>
      </View>

      {/* --- BUTONI TOGGLE I FORMËS --- */}
      <TouchableOpacity 
          style={[dynamicStyles.formToggle, { backgroundColor: colors.cardBackground, borderColor: colors.borderColor }]} 
          onPress={toggleForm}
      >
          <Text style={[dynamicStyles.formToggleText, { color: colors.text }]}>
              {editingId ? '✏️ Ndrysho Shpenzimin' : isFormVisible ? '➖ Mbylle Formën' : '➕ Shto Shpenzim të Ri'}
          </Text>
          <Ionicons 
              name={isFormVisible ? "chevron-up-outline" : "chevron-down-outline"} 
              size={24} 
              color={colors.secondaryText} 
          />
      </TouchableOpacity>


      {/* --- FORM SECTION (SHFAQET VETËM NËSE isFormVisible ËSHTË TRUE) --- */}
      {isFormVisible && (
        <View style={[dynamicStyles.formCard, { backgroundColor: colors.cardBackground, shadowColor: colors.shadowColor, marginTop: 0 }]}>
            <TextInput 
              style={[dynamicStyles.input, { backgroundColor: colors.background, borderColor: colors.borderColor, color: colors.text }]} 
              placeholder="Përshkrimi" 
              placeholderTextColor={colors.secondaryText}
              value={title}
              onChangeText={setTitle}
            />

            <View style={dynamicStyles.rowInputContainer}>
                <View style={[dynamicStyles.amountWrapper, { backgroundColor: colors.background, borderColor: colors.borderColor }]}>
                    <Text style={[dynamicStyles.currencyPrefix, { color: colors.secondaryText }]}>€</Text>
                    <TextInput 
                        style={[dynamicStyles.amountInput, { color: colors.text }]} 
                        placeholder="0.0" 
                        keyboardType="numeric"
                        placeholderTextColor={colors.secondaryText}
                        value={amount}
                        onChangeText={setAmount}
                    />
                </View>

                {/* CUSTOM DROPDOWN INPUT (Hap Modal-in) */}
                <TouchableOpacity 
                    style={[dynamicStyles.pickerInput, { backgroundColor: colors.background, borderColor: colors.borderColor }]} 
                    onPress={() => setIsCategoryModalVisible(true)}
                >
                    <Text style={[dynamicStyles.pickerText, { color: colors.text }]}>
                        {selectedCategoryLabel}
                    </Text>
                    <Ionicons name="chevron-down-outline" size={20} color={colors.secondaryText} />
                </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[dynamicStyles.submitButton, { backgroundColor: editingId ? '#007AFF' : colors.primary }]} 
              onPress={handleSubmit}
            >
              <Text style={dynamicStyles.submitButtonText}>
                {editingId ? "Ruaj Ndryshimet" : "Shto në Listë"}
              </Text>
            </TouchableOpacity>

            {editingId && (
                 <TouchableOpacity onPress={() => {setEditingId(null); setTitle(''); setAmount(''); setCategory('Food'); setIsFormVisible(false);}} style={{marginTop: 10}}>
                     <Text style={[dynamicStyles.cancelText, { color: colors.secondaryText }]}>Anulo Editimin</Text>
                 </TouchableOpacity>
            )}
        </View>
      )}

      {/* --- SPENDING OVERVIEW CHART --- */}
      {grandTotal > 0 && (
          <View style={[dynamicStyles.chartContainer, { backgroundColor: colors.cardBackground, borderColor: colors.borderColor }]}>
              <Text style={[dynamicStyles.chartHeader, { color: colors.text }]}>Përmbledhje Shpenzimesh (Total: {formatCurrency(grandTotal)})</Text>
              
              {chartData.map((data) => (
                  <View key={data.categoryValue} style={dynamicStyles.chartRow}>
                      <View style={dynamicStyles.chartLabelContainer}>
                          <Text style={[dynamicStyles.chartLabel, { color: data.color }]}>
                            {data.label.split(' ')[0]} {data.label.split(' ').slice(1).join(' ')}
                          </Text>
                          <Text style={[dynamicStyles.chartPercentage, { color: colors.secondaryText }]}>
                              ({data.percentage}%)
                          </Text>
                      </View>
                      
                      {/* Vizualizimi i Shufrave */}
                      <View style={[dynamicStyles.barWrapper, { backgroundColor: colors.background }]}>
                          <View style={[
                              dynamicStyles.bar, 
                              { width: `${data.percentage}%`, backgroundColor: data.color }
                          ]} />
                      </View>
                      
                      <Text style={[dynamicStyles.chartAmount, { color: colors.text }]}>
                          {formatCurrency(data.amount)}
                      </Text>
                  </View>
              ))}
          </View>
      )}


      {/* --- SHIRITI I FILTRIMIT TË KATEGORIVE (CHIPS) --- */}
      <View style={dynamicStyles.categoryFilterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.value;
            
            const categoryColor = cat.value === 'All' 
              ? colors.primary 
              : (colors.categoryColors[cat.value] || colors.secondaryText);

            const chipBackgroundColor = isSelected 
              ? categoryColor + '30'
              : colors.cardBackground;
              
            const chipTextColor = isSelected 
              ? categoryColor 
              : colors.secondaryText;
              
            const chipBorderColor = isSelected 
              ? categoryColor 
              : colors.borderColor;

            return (
              <TouchableOpacity
                key={cat.value}
                style={[
                  dynamicStyles.chip,
                  { 
                    backgroundColor: chipBackgroundColor, 
                    borderColor: chipBorderColor,
                    ...(isSelected && { shadowColor: categoryColor, elevation: 3 })
                  }
                ]}
                onPress={() => setSelectedCategory(cat.value)}
              >
                <Text style={[dynamicStyles.chipText, { color: chipTextColor }]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>


      {/* --- LIST SECTION --- */}
      <View style={dynamicStyles.listContainer}>
        <Text style={[dynamicStyles.listHeader, { color: colors.text }]}>Transaksionet e Fundit</Text>
        <FlatList
          data={filteredExpenses} 
          keyExtractor={(item) => item.id}
          renderItem={renderExpenseItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
        {filteredExpenses.length === 0 && (
             <Text style={[dynamicStyles.noDataText, {color: colors.secondaryText}]}>Nuk ka shpenzime për kategorinë "{selectedCategory === 'All' ? 'të gjitha' : selectedCategory}".</Text>
        )}
      </View>
      
      {/* --- TOTAL SECTION --- */}
      <View style={[dynamicStyles.totalContainer, { backgroundColor: colors.cardBackground, borderColor: colors.borderColor }]}>
        <Text style={[dynamicStyles.totalText, { color: colors.text }]}>Total i {selectedCategory === 'All' ? 'Përgjithshëm' : selectedCategory}:</Text>
        <Text style={[dynamicStyles.totalAmount, { color: colors.danger }]}>
            {formatCurrency(totalExpenses)}
        </Text>
      </View>
      
    </KeyboardAvoidingView>
  );
};

// Funksioni për të krijuar stilet dinamike
const createDynamicStyles = (colors) => StyleSheet.create({
    screen: { flex: 1, paddingTop: 60, },
    headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 15, },
    headerTitle: { fontSize: 26, fontWeight: '800', },
    themeToggle: { padding: 5, },
    
    // STILE TË REJA PËR BUTONIN TOGGLE TË FORMËS
    formToggle: {
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
        marginBottom: 20,
        borderWidth: 1, 
        borderColor: colors.borderColor,
    },
    formToggleText: {
        fontSize: 18,
        fontWeight: '700',
    },
    
    formCard: { 
        marginHorizontal: 20, 
        borderRadius: 20, 
        padding: 20, 
        shadowOffset: { width: 0, height: 4 }, 
        shadowOpacity: 0.1, 
        shadowRadius: 12, 
        elevation: 4, 
        marginBottom: 20,
    },
    
    // --- STILE TË REJA PËR CHART ---
    chartContainer: {
        marginHorizontal: 20,
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        borderWidth: 1,
    },
    chartHeader: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 15,
        textAlign: 'center',
    },
    chartRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        justifyContent: 'space-between',
    },
    chartLabelContainer: {
        width: '30%', 
        flexDirection: 'row',
        alignItems: 'center',
    },
    chartLabel: {
        fontSize: 13,
        fontWeight: '700',
    },
    chartPercentage: {
        fontSize: 11,
        marginLeft: 5,
    },
    barWrapper: {
        flex: 1, 
        height: 10, 
        borderRadius: 5, 
        overflow: 'hidden', 
        marginHorizontal: 10,
    },
    bar: {
        height: '100%',
        borderRadius: 5,
    },
    chartAmount: {
        fontSize: 14,
        fontWeight: '700',
        width: '25%', 
        textAlign: 'right',
    },
    // --- FUND STILE CHART ---

    input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12, },
    rowInputContainer: { 
        flexDirection: 'row', 
        justifyContent: 'space-between', 
        marginBottom: 15, 
        zIndex: 10,
    },
    amountWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, marginRight: 10, },
    currencyPrefix: { fontSize: 18, fontWeight: '600', marginRight: 5, },
    amountInput: { flex: 1, paddingVertical: 14, fontSize: 18, fontWeight: '600', },
    
    pickerInput: {
        flex: 1.5,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 56, 
    },
    pickerText: {
        fontSize: 16,
        fontWeight: '600',
    },

    categoryFilterContainer: { 
        paddingHorizontal: 20, 
        marginBottom: 20,
        zIndex: 1, 
        maxHeight: 40 
    },
    chip: {
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 1,
        shadowColor: colors.shadowColor,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    chipText: {
        fontWeight: '600',
        fontSize: 14,
    },
    
    submitButton: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, },
    submitButtonText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16, },
    cancelText: { fontSize: 12, textAlign:'center', textDecorationLine:'underline' },
    listContainer: { flex: 1, paddingHorizontal: 20, },
    listHeader: { fontSize: 18, fontWeight: '700', marginBottom: 15, },
    noDataText: { textAlign: 'center', marginTop: 20, fontSize: 16 }, 
    itemContainer: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2, borderLeftWidth: 5, },
    iconBox: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15, },
    infoContainer: { flex: 1, },
    itemTitle: { fontSize: 16, fontWeight: '600', },
    itemCategory: { fontSize: 13, marginTop: 2, fontWeight: '600', },
    rightSection: { alignItems: 'flex-end', },
    itemAmount: { fontSize: 16, fontWeight: '700', },
    actionsRow: { flexDirection: 'row', marginTop: 8, },
    actionBtn: { marginLeft: 12, padding: 4, },
    deleteBox: { 
        backgroundColor: '#E74C3C', 
        justifyContent: 'center', 
        alignItems: 'center', 
        width: 80, 
        height: '100%', 
        marginLeft: 10, 
        borderRadius: 16, 
    },
    deleteText: { color: 'white', fontWeight: 'bold', fontSize: 12, marginTop: 5, },
    totalContainer: { padding: 15, marginHorizontal: 20, marginBottom: 10, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', borderWidth: 1, },
    totalText: { fontSize: 18, fontWeight: '600', },
    totalAmount: { fontSize: 18, fontWeight: '700', },

    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        width: '100%',
        padding: 20,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        maxHeight: '60%',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 15,
        textAlign: 'center',
    },
    modalList: {
        marginBottom: 15,
    },
    modalItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        paddingHorizontal: 10,
    },
    modalItemText: {
        fontSize: 16,
    },
    modalItemSelected: {
        backgroundColor: colors.primary + '10',
        borderRadius: 8,
    },
    modalCloseBtn: {
        borderRadius: 12, 
        paddingVertical: 14, 
        alignItems: 'center', 
    }
});

export default ExpensesScreen;