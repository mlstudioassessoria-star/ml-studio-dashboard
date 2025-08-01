import React, { useState, useEffect } from 'react';
import { Plus, MessageCircle, X, Calendar, CheckCircle, Clock, TrendingUp, Loader2 } from 'lucide-react';

// Firebase imports REAIS
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, onSnapshot, collection } from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAZWAXe7TiDSAc7hAQ0ndigBzOBIMwHn_4",
  authDomain: "ml-studio-backend.firebaseapp.com",
  projectId: "ml-studio-backend",
  storageBucket: "ml-studio-backend.firebasestorage.app",
  messagingSenderId: "8489167560",
  appId: "1:8489167560:web:468a79bc9ee083718113fd",
  measurementId: "G-82N1ECS79K"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

const MLStudioDashboard = () => {
  const [tasks, setTasks] = useState({
    segunda: [],
    terca: [],
    quarta: [],
    quinta: [],
    sexta: [],
    sabado: [],
    domingo: [],
    semPrazo: []
  });
  
  const [completedTasks, setCompletedTasks] = useState([]);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [draggedTask, setDraggedTask] = useState(null);
  const [draggedFrom, setDraggedFrom] = useState(null);
  const [draggedCompletedTask, setDraggedCompletedTask] = useState(null);
  const [draggedCompletedIndex, setDraggedCompletedIndex] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [clients, setClients] = useState([]);
  const [showClientSuggestions, setShowClientSuggestions] = useState({});

  const daysOfWeek = [
    { key: 'segunda', label: 'Segunda' },
    { key: 'terca', label: 'Terça' },
    { key: 'quarta', label: 'Quarta' },
    { key: 'quinta', label: 'Quinta' },
    { key: 'sexta', label: 'Sexta' },
    { key: 'sabado', label: 'Sábado' },
    { key: 'domingo', label: 'Domingo' },
    { key: 'semPrazo', label: 'Sem Prazo' }
  ];

  const tagColors = {
    Beat: 'bg-purple-600 text-purple-100',
    Mix: 'bg-purple-500 text-purple-100',
    Edit: 'bg-purple-700 text-purple-100'
  };

  // Inicialização REAL do Firebase
  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        setConnectionStatus('connecting');
        
        // Autenticação anônima REAL
        const userCredential = await signInAnonymously(auth);
        const user = userCredential.user;
        setUserId(user.uid);
        
        // Listener de autenticação
        const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
          if (user) {
            setUserId(user.uid);
            loadUserData(user.uid);
          } else {
            setUserId(null);
            setConnectionStatus('error');
          }
        });
        
        setConnectionStatus('connected');
        setLoading(false);
        
        return () => unsubscribeAuth();
      } catch (error) {
        console.error('Erro ao conectar com Firebase:', error);
        setConnectionStatus('error');
        setLoading(false);
      }
    };

    initializeFirebase();
  }, []);

  // Carregamento REAL de dados do Firebase
  const loadUserData = async (uid) => {
    try {
      // Carregar tarefas
      const tasksDoc = await getDoc(doc(db, 'users', uid, 'data', 'tasks'));
      if (tasksDoc.exists()) {
        setTasks(tasksDoc.data());
      }

      // Carregar tarefas completadas
      const completedDoc = await getDoc(doc(db, 'users', uid, 'data', 'completedTasks'));
      if (completedDoc.exists()) {
        setCompletedTasks(completedDoc.data());
      }

      // Carregar clientes
      const clientsDoc = await getDoc(doc(db, 'users', uid, 'data', 'clients'));
      if (clientsDoc.exists()) {
        setClients(clientsDoc.data());
      }

      console.log(`Dados carregados para usuário: ${uid}`);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    }
  };

  // Salvamento REAL no Firebase
  const saveToFirebase = async (dataType, data) => {
    if (!userId) return;
    
    try {
      setSaving(true);
      await setDoc(doc(db, 'users', userId, 'data', dataType), data);
      console.log(`${dataType} salvos no Firebase`);
    } catch (error) {
      console.error('Erro ao salvar:', error);
    } finally {
      setSaving(false);
    }
  };

  // Salva cliente REAL no Firebase
  const saveClient = async (clientName) => {
    if (!clientName || clients.includes(clientName)) return;
    
    try {
      const updatedClients = [...clients, clientName];
      setClients(updatedClients);
      await saveToFirebase('clients', updatedClients);
      console.log(`Cliente ${clientName} salvo`);
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
    }
  };

  // Salva dados REAIS da música na pasta do cliente
  const saveClientTrackData = async (clientName, trackTitle, trackData) => {
    if (!clientName || !trackTitle || !userId) return;
    
    try {
      await setDoc(
        doc(db, 'users', userId, 'clients', clientName, 'tracks', trackTitle), 
        {
          ...trackData,
          savedAt: new Date().toISOString()
        }
      );
      console.log(`Dados da música "${trackTitle}" salvos para cliente "${clientName}"`);
    } catch (error) {
      console.error('Erro ao salvar dados da música:', error);
    }
  };

  const addTask = async (day) => {
    const newTask = {
      id: Date.now(),
      title: 'Nova Música',
      client: '',
      tag: 'Beat',
      completed: false,
      comments: '',
      createdAt: new Date().toISOString()
    };
    
    const updatedTasks = {
      ...tasks,
      [day]: [...tasks[day], newTask]
    };
    
    setTasks(updatedTasks);
    await saveToFirebase('tasks', updatedTasks);
  };

  const updateTask = async (day, taskId, updates) => {
    const updatedTasks = {
      ...tasks,
      [day]: tasks[day].map(task => 
        task.id === taskId ? { ...task, ...updates } : task
      )
    };
    
    setTasks(updatedTasks);
    await saveToFirebase('tasks', updatedTasks);
    
    // Se o cliente foi atualizado, salva no Firebase
    if (updates.client) {
      const clientName = updates.client.toUpperCase();
      await saveClient(clientName);
      
      // Salva dados da música na pasta do cliente
      const task = updatedTasks[day].find(t => t.id === taskId);
      if (task) {
        await saveClientTrackData(clientName, task.title, task);
      }
    }
  };

  const completeTask = async (day, taskId) => {
    const task = tasks[day].find(t => t.id === taskId);
    if (task) {
      const completedTask = { 
        ...task, 
        completed: true, 
        paid: false,
        completedAt: new Date().toLocaleString('pt-BR') 
      };
      
      const newCompletedTasks = [completedTask, ...completedTasks.slice(0, 9)];
      const updatedTasks = {
        ...tasks,
        [day]: tasks[day].filter(t => t.id !== taskId)
      };
      
      setCompletedTasks(newCompletedTasks);
      setTasks(updatedTasks);
      
      await Promise.all([
        saveToFirebase('tasks', updatedTasks),
        saveToFirebase('completedTasks', newCompletedTasks)
      ]);
    }
  };

  const togglePaidStatus = async (index) => {
    const updatedCompletedTasks = completedTasks.map((task, i) => 
      i === index ? { ...task, paid: !task.paid } : task
    );
    
    setCompletedTasks(updatedCompletedTasks);
    await saveToFirebase('completedTasks', updatedCompletedTasks);
  };

  // Filtra clientes baseado no input
  const getFilteredClients = (input) => {
    if (!input) return [];
    return clients.filter(client => 
      client.toLowerCase().includes(input.toLowerCase())
    ).slice(0, 5);
  };

  // Mostra/esconde sugestões de cliente
  const handleClientFocus = (taskId) => {
    setShowClientSuggestions(prev => ({ ...prev, [taskId]: true }));
  };

  const handleClientBlur = (taskId) => {
    // Delay para permitir clique nas sugestões
    setTimeout(() => {
      setShowClientSuggestions(prev => ({ ...prev, [taskId]: false }));
    }, 200);
  };

  const selectClient = (taskId, day, clientName) => {
    updateTask(day, taskId, { client: clientName });
    setShowClientSuggestions(prev => ({ ...prev, [taskId]: false }));
  };

  const handleDragStart = (e, task, day) => {
    setDraggedTask(task);
    setDraggedFrom(day);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetDay) => {
    e.preventDefault();
    if (draggedTask && draggedFrom && draggedFrom !== targetDay) {
      const updatedTasks = {
        ...tasks,
        [draggedFrom]: tasks[draggedFrom].filter(t => t.id !== draggedTask.id),
        [targetDay]: [...tasks[targetDay], draggedTask]
      };
      
      setTasks(updatedTasks);
      await saveToFirebase('tasks', updatedTasks);
    }
    setDraggedTask(null);
    setDraggedFrom(null);
  };

  const handleCompletedDragStart = (e, task, index) => {
    setDraggedCompletedTask(task);
    setDraggedCompletedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCompletedDrop = async (e, targetIndex) => {
    e.preventDefault();
    if (draggedCompletedTask && draggedCompletedIndex !== null && draggedCompletedIndex !== targetIndex) {
      const newTasks = [...completedTasks];
      newTasks.splice(draggedCompletedIndex, 1);
      newTasks.splice(targetIndex, 0, draggedCompletedTask);
      
      setCompletedTasks(newTasks);
      await saveToFirebase('completedTasks', newTasks);
    }
    setDraggedCompletedTask(null);
    setDraggedCompletedIndex(null);
  };

  const openCommentModal = (task, day) => {
    setCurrentTask({ ...task, day });
    setShowCommentModal(true);
  };

  const saveComment = async (comment) => {
    if (currentTask) {
      await updateTask(currentTask.day, currentTask.id, { comments: comment });
      setShowCommentModal(false);
      setCurrentTask(null);
    }
  };

  const getTotalTasks = () => {
    return Object.values(tasks).flat().length;
  };

  const getTasksByTag = () => {
    const allTasks = Object.values(tasks).flat();
    return {
      Beat: allTasks.filter(t => t.tag === 'Beat').length,
      Mix: allTasks.filter(t => t.tag === 'Mix').length,
      Edit: allTasks.filter(t => t.tag === 'Edit').length
    };
  };

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-purple-400 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-100 mb-2">Carregando ML Studio...</h2>
          <p className="text-gray-400">Conectando ao Firebase</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6">
      {/* Header with Connection Status */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold text-purple-400">ML Studio Dashboard</h1>
          <div className="flex items-center gap-2">
            {saving && <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />}
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs ${
              connectionStatus === 'connected' ? 'bg-green-500 bg-opacity-20 text-green-400' :
              connectionStatus === 'connecting' ? 'bg-yellow-500 bg-opacity-20 text-yellow-400' :
              'bg-red-500 bg-opacity-20 text-red-400'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-400' :
                connectionStatus === 'connecting' ? 'bg-yellow-400 animate-pulse' :
                'bg-red-400'
              }`}></div>
              {connectionStatus === 'connected' ? 'Conectado' :
               connectionStatus === 'connecting' ? 'Conectando...' : 'Erro de conexão'}
            </div>
          </div>
        </div>
        <p className="text-gray-400">Gerencie seus trabalhos de beat e mixagem</p>
      </div>

      {/* Weekly Calendar */}
      <div className="grid grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
        {daysOfWeek.map((day) => (
          <div
            key={day.key}
            className="bg-gray-900 rounded-lg p-4 min-h-96 border border-gray-800"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, day.key)}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-200">{day.label}</h3>
              <span className="text-xs text-purple-400 bg-purple-400 bg-opacity-20 px-2 py-1 rounded-full">{tasks[day.key].length}</span>
            </div>
            
            <button
              onClick={() => addTask(day.key)}
              disabled={saving}
              className="w-full mb-4 border-2 border-dashed border-gray-700 hover:border-purple-500 hover:bg-purple-500 hover:bg-opacity-10 rounded-lg p-3 text-gray-400 hover:text-purple-400 transition-all duration-200 flex items-center justify-center gap-2 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span className="text-sm">Adicionar</span>
            </button>

            <div className="space-y-3">
              {tasks[day.key].map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task, day.key)}
                  className="bg-gray-800 rounded-lg p-3 cursor-move hover:bg-gray-750 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-200 border border-gray-700 hover:border-purple-500/50"
                  style={{
                    transform: 'translateZ(0)', // GPU acceleration
                  }}
                >
                  <input
                    type="text"
                    value={task.title}
                    onChange={(e) => updateTask(day.key, task.id, { title: e.target.value })}
                    className="w-full bg-transparent text-gray-100 font-medium mb-2 border-none outline-none placeholder-gray-500"
                    placeholder="Nome da música"
                  />
                  
                  <div className="relative mb-2">
                    <input
                      type="text"
                      value={task.client || ''}
                      onChange={(e) => updateTask(day.key, task.id, { client: e.target.value.toUpperCase() })}
                      onFocus={() => handleClientFocus(task.id)}
                      onBlur={() => handleClientBlur(task.id)}
                      className="w-full bg-transparent text-gray-300 text-sm border-none outline-none placeholder-gray-500"
                      placeholder="NOME DO CLIENTE"
                    />
                    
                    {/* Sugestões de clientes */}
                    {showClientSuggestions[task.id] && task.client && getFilteredClients(task.client).length > 0 && (
                      <div className="absolute top-full left-0 right-0 bg-gray-700 border border-gray-600 rounded-md mt-1 z-10 max-h-32 overflow-y-auto">
                        {getFilteredClients(task.client).map((client, index) => (
                          <div
                            key={index}
                            onClick={() => selectClient(task.id, day.key, client)}
                            className="px-3 py-2 text-sm text-gray-200 hover:bg-gray-600 cursor-pointer"
                          >
                            {client}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between mb-2">
                    <select
                      value={task.tag}
                      onChange={(e) => updateTask(day.key, task.id, { tag: e.target.value })}
                      className={`text-xs px-2 py-1 rounded-full ${tagColors[task.tag]} border-none outline-none cursor-pointer`}
                    >
                      <option value="Beat">Beat</option>
                      <option value="Mix">Mix</option>
                      <option value="Edit">Edit</option>
                    </select>
                    
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => completeTask(day.key, task.id)}
                        className="w-4 h-4 appearance-none border-2 border-gray-500 rounded checked:bg-green-500 checked:border-green-500 relative checked:after:content-['✓'] checked:after:text-white checked:after:text-xs checked:after:absolute checked:after:inset-0 checked:after:flex checked:after:items-center checked:after:justify-center hover:border-green-400 transition-colors duration-200"
                      />
                      <span className="text-xs text-gray-400">Concluído</span>
                    </label>
                  </div>
                  
                  <button
                    onClick={() => openCommentModal(task, day.key)}
                    className="text-gray-400 hover:text-purple-400 transition-colors duration-200 hover:scale-110"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tasks in Progress */}
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 hover:border-gray-700 transition-colors duration-200">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="w-6 h-6 text-purple-400" />
            <h3 className="text-xl font-semibold text-gray-100">Tarefas em Andamento</h3>
          </div>
          
          <div className="grid grid-cols-3 gap-4 mb-6">
            {Object.entries(getTasksByTag()).map(([tag, count]) => (
              <div key={tag} className="text-center bg-gray-800 rounded-lg p-3 hover:bg-gray-750 transition-colors duration-200">
                <div className="text-2xl font-bold text-purple-400">{count}</div>
                <div className="text-sm text-gray-400">{tag}</div>
              </div>
            ))}
          </div>
          
          <div className="text-center bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors duration-200">
            <div className="text-3xl font-bold text-gray-100 mb-2">{getTotalTasks()}</div>
            <div className="text-gray-400">Total de Trabalhos</div>
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="bg-gray-900 rounded-lg p-6 border border-gray-800 hover:border-gray-700 transition-colors duration-200">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="w-6 h-6 text-green-400" />
            <h3 className="text-xl font-semibold text-gray-100">Tarefas Finalizadas</h3>
          </div>
          
          <div className="text-center mb-6 bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors duration-200">
            <div className="text-3xl font-bold text-green-400">{completedTasks.length}</div>
            <div className="text-gray-400">Concluídas esta semana</div>
          </div>
          
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {completedTasks.slice(0, 10).map((task, index) => (
              <div 
                key={`${task.id}-${index}`}
                draggable
                onDragStart={(e) => handleCompletedDragStart(e, task, index)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleCompletedDrop(e, index)}
                className="flex items-center justify-between bg-gray-800 rounded p-2 hover:bg-gray-750 hover:scale-105 transition-all duration-200 cursor-move border border-gray-700 hover:border-gray-600 hover:shadow-lg"
              >
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-100">{task.title}</div>
                  <div className="text-xs text-purple-300">{task.client}</div>
                  <div className="text-xs text-gray-400">{task.completedAt}</div>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${tagColors[task.tag]}`}>
                    {task.tag}
                  </span>
                  
                  <button
                    onClick={() => togglePaidStatus(index)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                      task.paid ? 'bg-green-500' : 'bg-gray-600'
                    }`}
                  >
                    <span className="sr-only">
                      {task.paid ? 'Pago' : 'Não pago'}
                    </span>
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                        task.paid ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  
                  <span className={`text-xs font-medium ${task.paid ? 'text-green-400' : 'text-gray-400'}`}>
                    {task.paid ? 'Pago' : 'Não pago'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Comment Modal */}
      {showCommentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-900 rounded-lg p-6 w-96 max-w-90vw border border-gray-700 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-100">Comentários - {currentTask?.title}</h3>
              <button
                onClick={() => setShowCommentModal(false)}
                className="text-gray-400 hover:text-gray-100 hover:scale-110 transition-all duration-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <textarea
              value={currentTask?.comments || ''}
              onChange={(e) => setCurrentTask(prev => ({ ...prev, comments: e.target.value }))}
              placeholder="Adicione links, observações, informações dos arquivos..."
              className="w-full h-32 bg-gray-800 text-gray-100 p-3 rounded border border-gray-600 resize-none focus:border-purple-500 outline-none placeholder-gray-500 transition-colors duration-200"
            />
            
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => saveComment(currentTask?.comments)}
                disabled={saving}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded transition-all duration-200 hover:scale-105 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Salvar
              </button>
              <button
                onClick={() => setShowCommentModal(false)}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-100 py-2 px-4 rounded transition-all duration-200 hover:scale-105"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MLStudioDashboard;