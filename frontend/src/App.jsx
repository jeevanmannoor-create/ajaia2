import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import {
  Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, List, ListOrdered,
  Quote, Undo2, Redo2, FileText, Plus, Search, Share2, Upload, MoreHorizontal,
  ChevronLeft, Cloud, Check, Clock3, LogOut, X, Copy, Trash2, Users, LockKeyhole,
  FileUp, PanelLeftClose, PanelLeftOpen, Sparkles, AlertCircle
} from 'lucide-react'
import { api, emptyDoc } from './api'

const dateLabel = (value) => {
  if (!value) return 'Just now'
  const date = new Date(value)
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
const initials = (name = '?') => name.slice(0, 2).toUpperCase()

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const result = mode === 'login'
        ? await api.login({ username, password })
        : await api.register({ username, email, password })
      onAuth(result)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <main className="auth-shell">
    <div className="auth-art">
      <div className="brand brand-light"><span className="brand-mark"><FileText size={18}/></span> ajaia<span className="brand-docs">docs</span></div>
      <div className="art-copy"><div className="eyebrow light-eyebrow"><Sparkles size={13}/> YOUR SHARED WORKSPACE</div><h1>Good work<br/>starts with a<br/><em>clear page.</em></h1><p>A thoughtful space for your team's ideas, notes, and plans to take shape.</p></div>
      <div className="art-note"><div className="note-lines"><i/><i/><i/><i/></div><span>Ideas, in good company.</span></div>
      <div className="art-orb orb-one"/><div className="art-orb orb-two"/>
    </div>
    <div className="auth-panel"><div className="auth-top"><span className="muted">AJAIA WORKSPACE</span><span className="status-dot"/> PRIVATE & SECURE</div>
      <form className="auth-form" onSubmit={submit}><div className="eyebrow">WELCOME {mode === 'login' ? 'BACK' : 'ABOARD'}</div><h2>{mode === 'login' ? 'Sign in to your space' : 'Create your workspace'}</h2><p className="subtle">{mode === 'login' ? 'Pick up right where your team left off.' : 'A few details and you’re ready to write.'}</p>
        <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required placeholder="Your username"/></label>
        {mode === 'register' && <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>}
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} required minLength={mode==='register'?8:1} placeholder="Enter your password"/></label>
        {error && <div className="inline-error"><AlertCircle size={15}/>{error}</div>}
        <button className="primary-btn full-btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></button>
        <div className="auth-switch">{mode === 'login' ? 'New to Ajaia?' : 'Already have an account?'} <button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Create an account':'Sign in'}</button></div>
      </form><div className="auth-foot">Built for focused work <span>·</span> Ajaia Docs</div>
    </div>
  </main>
}

function Toolbar({ editor }) {
  if (!editor) return null
  const tools = [
    { label: 'Bold', icon: Bold, action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold') },
    { label: 'Italic', icon: Italic, action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic') },
    { label: 'Underline', icon: UnderlineIcon, action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive('underline') },
    'sep',
    { label: 'Heading 1', icon: Heading1, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }) },
    { label: 'Heading 2', icon: Heading2, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
    'sep',
    { label: 'Bulleted list', icon: List, action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList') },
    { label: 'Numbered list', icon: ListOrdered, action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList') },
    { label: 'Quote', icon: Quote, action: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
  ]
  return <div className="toolbar">{tools.map((tool, i) => tool === 'sep' ? <span className="tool-separator" key={`s${i}`}/> : <button key={tool.label} title={tool.label} className={`tool-btn ${tool.active?'tool-active':''}`} onClick={tool.action}><tool.icon size={16}/></button>)}<span className="toolbar-spacer"/><button className="tool-btn" title="Undo" onClick={()=>editor.chain().focus().undo().run()}><Undo2 size={16}/></button><button className="tool-btn" title="Redo" onClick={()=>editor.chain().focus().redo().run()}><Redo2 size={16}/></button></div>
}

function ShareDialog({ document, token, onClose, onChanged }) {
  const [username, setUsername] = useState('')
  const [permission, setPermission] = useState('viewer')
  const [shares, setShares] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async()=>{ try { setShares(await api.shares(token, document.id)) } catch(e) { setError(e.message) } },[token,document.id])
  useEffect(()=>{load()},[load])
  async function add(e) { e.preventDefault(); setBusy(true); setError(''); try { await api.shareDocument(token,document.id,{username:username.trim(),permission}); setUsername(''); await load(); onChanged() } catch(e) { setError(e.message) } finally {setBusy(false)} }
  async function remove(name) { try { await api.revokeShare(token,document.id,name); await load(); onChanged() } catch(e) {setError(e.message)} }
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="modal share-modal"><div className="modal-head"><div><div className="eyebrow">DOCUMENT ACCESS</div><h3>Share “{document.title || 'Untitled'}”</h3></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></div>
    <p className="subtle modal-intro">Invite a teammate by their Ajaia username and choose what they can do.</p>
    <form className="share-form" onSubmit={add}><input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter username" required/><select value={permission} onChange={e=>setPermission(e.target.value)}><option value="viewer">Can view</option><option value="editor">Can edit</option></select><button className="primary-btn" disabled={busy}>{busy?'Adding…':'Share'}</button></form>
    {error && <div className="inline-error"><AlertCircle size={15}/>{error}</div>}
    <div className="people-title">PEOPLE WITH ACCESS <span>{shares.length+1}</span></div>
    <div className="person-row"><div className="avatar owner-avatar">{initials(document.owner?.username)}</div><div className="person-meta"><strong>{document.owner?.username || 'You'} (you)</strong><small>Owner</small></div><span className="permission-label">Full access</span></div>
    {shares.map(s=><div className="person-row" key={s.id}><div className="avatar">{initials(s.user.username)}</div><div className="person-meta"><strong>{s.user.username}</strong><small>{s.user.email || 'Ajaia member'}</small></div><span className="permission-label">{s.permission==='editor'?'Can edit':'Can view'}</span><button className="tiny-icon" title="Remove access" onClick={()=>remove(s.user.username)}><X size={15}/></button></div>)}
    {shares.length===0 && <div className="empty-shares">No one else has access yet.</div>}
    <div className="modal-bottom"><LockKeyhole size={14}/> Only people you invite can access this document.</div>
  </section></div>
}

function EditorPane({ document, onContentChange, onBack, onShare, saveState, canEdit, onRename }) {
  const editor = useEditor({
    extensions: [StarterKit, Underline],
    content: document.content && Object.keys(document.content).length ? document.content : emptyDoc,
    editable: canEdit,
    editorProps: { attributes: { class: 'tiptap-editor', spellcheck: 'true', 'aria-label': 'Document content' } },
    onUpdate: ({ editor }) => onContentChange(editor.getJSON()),
  }, [document.id])
  useEffect(()=>{ if(editor) editor.setEditable(canEdit) },[editor,canEdit])
  return <div className="editor-layout"><header className="editor-header"><div className="editor-header-left"><button className="back-btn" onClick={onBack}><ChevronLeft size={17}/><span>All documents</span></button><span className="header-divider"/><div className="doc-breadcrumb"><FileText size={15}/><span>{document.title}</span></div></div><div className="editor-header-right"><div className={`save-indicator ${saveState==='error'?'save-error':''}`}>{saveState==='saving'?<><Cloud size={15}/> Saving</>:saveState==='saved'?<><Check size={15}/> Saved</>:saveState==='error'?<><AlertCircle size={15}/> Not saved</>:<><Clock3 size={15}/> Synced</>}</div>{document.access==='owner' && <button className="share-btn" onClick={onShare}><Share2 size={15}/> Share</button>}</div></header>
    <div className="editor-title-wrap"><input className="document-title" value={document.title} onChange={e=>onRename(e.target.value)} aria-label="Document title" disabled={!canEdit}/><div className="doc-meta">{document.access==='owner'?'Created by you':`Shared with you · ${document.access==='editor'?'Can edit':'View only'}`} <span>·</span> Last edited {dateLabel(document.updated_at)}</div></div>
    <div className="editor-toolbar-wrap">{canEdit?<Toolbar editor={editor}/>:<div className="readonly-note"><LockKeyhole size={14}/> You have view-only access</div>}</div>
    <div className="paper-scroll"><article className="paper"><EditorContent editor={editor}/></article></div>
    <footer className="editor-footer"><span>Words are better when shared.</span><span>{canEdit?'Changes save automatically':'View-only document'}</span></footer>
  </div>
}

function App() {
  const [auth, setAuth] = useState(()=>{try{return JSON.parse(localStorage.getItem('ajaia_auth')||'null')}catch{return null}})
  const [user, setUser] = useState(null)
  const [documents, setDocuments] = useState([])
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saveState, setSaveState] = useState('saved')
  const [shareOpen, setShareOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [toast, setToast] = useState('')
  const saveTimer = useRef(null)
  const titleTimer = useRef(null)
  const latestDoc = useRef(null)
  const pendingContent = useRef(null)
  const pendingTitle = useRef(null)
  const saveQueue = useRef(Promise.resolve())

  const token = auth?.token
  const showToast = (message) => { setToast(message); window.clearTimeout(showToast.timer); showToast.timer=window.setTimeout(()=>setToast(''),2600) }

  const loadDocuments = useCallback(async()=>{
    if(!token) return
    setLoading(true); setError('')
    try { const data=await api.documents(token); setDocuments(data) }
    catch(e) { setError(e.message) }
    finally { setLoading(false) }
  },[token])

  useEffect(()=>{
    if(!auth?.token) return
    localStorage.setItem('ajaia_auth',JSON.stringify(auth))
    api.me(auth.token).then(setUser).catch(()=>{localStorage.removeItem('ajaia_auth');setAuth(null);setUser(null)})
    loadDocuments()
  },[auth?.token,loadDocuments])

  useEffect(()=>{latestDoc.current=selected},[selected])
  useEffect(()=>{
    const warnBeforeLeaving = (event) => {
      if (saveState === 'saving' || saveState === 'error') { event.preventDefault(); event.returnValue = '' }
    }
    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [saveState])
  useEffect(()=>()=>{clearTimeout(saveTimer.current);clearTimeout(titleTimer.current)},[])

  function handleAuth(result) { localStorage.setItem('ajaia_auth',JSON.stringify(result)); setAuth(result); setUser(result.user) }
  async function logout() { const saved = selected ? await flushPendingSaves() : true; if (!saved) return; localStorage.removeItem('ajaia_auth'); setAuth(null);setUser(null);setSelected(null);setDocuments([]) }

  async function createDocument() {
    const saved = selected ? await flushPendingSaves() : true
    if (!saved) return
    setError('')
    try { const doc=await api.createDocument(token,{title:'Untitled document',content:emptyDoc}); await loadDocuments();setSelected(doc);setFilter('all');showToast('New document created') }
    catch(e){setError(e.message)}
  }
  async function openDocument(doc) {
    setError('')
    try { const full=await api.getDocument(token,doc.id);setSelected(full);setMobileMenu(false);setSaveState('saved') }
    catch(e){setError(e.message)}
  }
  async function flushPendingSaves() {
    clearTimeout(saveTimer.current)
    clearTimeout(titleTimer.current)
    const current = latestDoc.current
    if (!current) return true
    const id = current.id
    const payload = {}
    if (pendingContent.current?.id === id) {
      payload.content = pendingContent.current.content
      pendingContent.current = null
    }
    if (pendingTitle.current?.id === id) {
      payload.title = pendingTitle.current.title.trim() || 'Untitled document'
      pendingTitle.current = null
    }
    if (Object.keys(payload).length) {
      setSaveState('saving')
      saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
        const updated = await api.updateDocument(token, id, payload)
        setSelected(prev => {
          if (prev?.id !== id) return prev
          // Keep newer local edits if the user typed while this request was in flight.
          return { ...prev, ...updated,
            ...(pendingContent.current?.id === id ? { content: prev.content } : {}),
            ...(pendingTitle.current?.id === id ? { title: prev.title } : {}),
          }
        })
        loadDocuments()
      })
    }
    try {
      await saveQueue.current
      if (pendingContent.current?.id === id || pendingTitle.current?.id === id) {
        return flushPendingSaves()
      }
      setSaveState('saved')
      return true
    } catch (e) {
      // Keep failed data queued so leaving the editor can retry instead of silently dropping it.
      if (payload.content !== undefined && pendingContent.current?.id !== id) pendingContent.current = { id, content: payload.content }
      if (payload.title !== undefined && pendingTitle.current?.id !== id) pendingTitle.current = { id, title: payload.title }
      setSaveState('error')
      setError(`Your latest changes were not saved: ${e.message}`)
      return false
    }
  }

  function changeContent(content) {
    setSelected(prev=>prev?{...prev,content}:prev)
    pendingContent.current = { id: latestDoc.current?.id, content }
    setSaveState('saving')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => { flushPendingSaves() }, 700)
  }

  function renameDocument(title) {
    setSelected(prev=>prev?{...prev,title}:prev)
    pendingTitle.current = { id: latestDoc.current?.id, title }
    setSaveState('saving')
    clearTimeout(titleTimer.current)
    titleTimer.current = setTimeout(() => { flushPendingSaves() }, 650)
  }
  async function importFile(e) {
    const file=e.target.files?.[0];e.target.value='';if(!file)return
    try {const doc=await api.importFile(token,file);await loadDocuments();setSelected(doc);showToast('File imported successfully')}
    catch(err){setError(err.message)}
  }
  async function deleteDocument(doc) {
    if(!window.confirm(`Delete “${doc.title}”? This cannot be undone.`))return
    try {await api.deleteDocument(token,doc.id);if(selected?.id===doc.id)setSelected(null);await loadDocuments();showToast('Document deleted')}
    catch(e){setError(e.message)}
  }

  const filteredDocs=useMemo(()=>documents.filter(d=>{
    const match=(`${d.title} ${d.owner?.username||''}`).toLowerCase().includes(search.toLowerCase())
    const kind=filter==='all'||(filter==='owned'&&d.access==='owner')||(filter==='shared'&&d.access!=='owner')
    return match&&kind
  }),[documents,search,filter])
  const ownedCount=documents.filter(d=>d.access==='owner').length
  const sharedCount=documents.length-ownedCount

  if(!auth?.token) return <AuthScreen onAuth={handleAuth}/> 
  if(!user) return <div className="loading-screen"><div className="loader"/>Preparing your workspace…</div>

  return <div className={`app-shell ${sidebarOpen?'':'sidebar-collapsed'}`}>
    <aside className={`sidebar ${mobileMenu?'mobile-open':''}`}>
      <div className="sidebar-brand"><div className="brand"><span className="brand-mark"><FileText size={17}/></span> ajaia<span className="brand-docs">docs</span></div><button className="icon-btn sidebar-collapse" onClick={()=>setSidebarOpen(false)} title="Collapse sidebar"><PanelLeftClose size={17}/></button></div>
      <button className="new-doc-btn" onClick={createDocument}><Plus size={17}/> New document <span>⌘ N</span></button>
      <div className="nav-caption">WORKSPACE</div>
      <button className={`nav-item ${filter==='all'?'nav-active':''}`} onClick={()=>setFilter('all')}><FileText size={17}/> All documents <span>{documents.length}</span></button>
      <button className={`nav-item ${filter==='owned'?'nav-active':''}`} onClick={()=>setFilter('owned')}><LockKeyhole size={16}/> My documents <span>{ownedCount}</span></button>
      <button className={`nav-item ${filter==='shared'?'nav-active':''}`} onClick={()=>setFilter('shared')}><Users size={17}/> Shared with me <span>{sharedCount}</span></button>
      <div className="sidebar-bottom"><div className="workspace-card"><div className="workspace-icon"><Sparkles size={16}/></div><div><strong>Your workspace</strong><small>Ideas take shape here.</small></div></div><div className="user-card"><div className="avatar user-avatar">{initials(user.username)}</div><div className="user-details"><strong>{user.username}</strong><small>Personal workspace</small></div><button className="tiny-icon" onClick={logout} title="Sign out"><LogOut size={16}/></button></div></div>
    </aside>
    <main className="main-area">
      {!selected ? <div className="dashboard"><header className="dashboard-header"><div className="dash-left"><button className="icon-btn mobile-sidebar-trigger" onClick={()=>setMobileMenu(true)} title="Open navigation"><PanelLeftOpen size={18}/></button>{!sidebarOpen&&<button className="icon-btn desktop-sidebar-trigger" onClick={()=>setSidebarOpen(true)}><PanelLeftOpen size={18}/></button>}<div><div className="eyebrow">YOUR WORKSPACE</div><h1>Good afternoon, {user.username}.</h1><p>Here's what's happening with your documents.</p></div></div><div className="dash-actions"><label className="import-btn"><Upload size={16}/> Import file<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={importFile}/></label><button className="primary-btn" onClick={createDocument}><Plus size={17}/> New document</button></div></header>
        <section className="welcome-strip"><div className="welcome-copy"><span className="welcome-kicker"><Sparkles size={13}/> A LITTLE SPACE TO THINK</span><h2>Make room for your<br/><em>next good idea.</em></h2><p>Start with a blank page, or bring in a file you're already working on.</p><button className="welcome-link" onClick={createDocument}>Create a document <span>↗</span></button></div><div className="welcome-visual"><div className="floating-sheet sheet-back"><div/><div/><div/></div><div className="floating-sheet sheet-front"><div className="sheet-icon"><FileText size={20}/></div><b>Your next idea</b><i/><i/><i/><div className="sheet-highlight"/></div><div className="sparkle s-a">✳</div><div className="sparkle s-b">✦</div><div className="sparkle s-c">·</div></div></section>
        <section className="documents-section"><div className="section-heading"><div><h2>Your documents <span>{documents.length}</span></h2><p>Everything you've created or that has been shared with you.</p></div><div className="doc-controls"><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search documents"/></div></div></div>
          {error&&<div className="error-banner"><AlertCircle size={16}/>{error}<button onClick={()=>setError('')}><X size={15}/></button></div>}
          {loading?<div className="loading-inline"><div className="loader"/> Loading your documents…</div>:filteredDocs.length===0?<div className="empty-state"><div className="empty-icon"><FileText size={24}/></div><h3>{search?'No matching documents':'Your page is waiting.'}</h3><p>{search?'Try another search term.':'Create a document or import a text/Markdown file to get started.'}</p><div className="empty-actions"><button className="primary-btn" onClick={createDocument}><Plus size={16}/> Create document</button><label className="secondary-btn"><Upload size={16}/> Import file<input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={importFile}/></label></div></div>:<div className="document-grid">{filteredDocs.map(doc=><article className="document-card" key={doc.id} onClick={()=>openDocument(doc)}><div className="card-top"><div className="doc-icon"><FileText size={19}/></div><button className="tiny-icon card-menu" title="Document options" onClick={e=>{e.stopPropagation();doc.access==='owner'?deleteDocument(doc):showToast('Only the owner can delete this document')}}>{doc.access==='owner'?<Trash2 size={15}/>:<MoreHorizontal size={16}/>}</button></div><h3>{doc.title||'Untitled document'}</h3><p className="card-excerpt">{doc.access==='owner'?'Created by you':`Shared by ${doc.owner?.username||'a teammate'}`}</p><div className="card-bottom"><span className={`access-chip ${doc.access==='owner'?'chip-owner':''}`}>{doc.access==='owner'?<LockKeyhole size={12}/>:<Users size={12}/>} {doc.access==='owner'?'Owned':doc.access==='editor'?'Can edit':'Can view'}</span><span className="card-date">{dateLabel(doc.updated_at)}</span></div></article>)}</div>}
        </section><footer className="dashboard-footer"><span>© 2026 Ajaia Docs</span><span>Made for thoughtful work.</span></footer>
      </div>:<EditorPane key={selected.id} document={selected} canEdit={selected.access==='owner'||selected.access==='editor'} onContentChange={changeContent} onBack={async()=>{const saved=await flushPendingSaves();if(saved){setSelected(null);loadDocuments()}}} onShare={()=>setShareOpen(true)} saveState={saveState} onRename={renameDocument}/>}
    </main>
    {shareOpen&&selected&&<ShareDialog document={selected} token={token} onClose={()=>setShareOpen(false)} onChanged={loadDocuments}/>}
    {toast&&<div className="toast"><Check size={15}/>{toast}</div>}
  </div>
}

export default App
