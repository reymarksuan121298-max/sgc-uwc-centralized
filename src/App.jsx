import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toPng } from 'html-to-image';
import { supabase } from './config/supabaseClient';
import { EMAILJS_CONFIG } from './config/emailjsConfig';
import { getLocalDateString, parseToDateString, formatDrawTime, getTicketTransId, isInactiveTellerRecord } from './utils/formatters';
import { isAdminRole, isSuperAdminRole, isSSRRole, isUnclaimedSpecialistRole, isOperationalNotification, canViewTab } from './utils/permissions';
import MainLayout from './layouts/MainLayout';
import AppRoutes from './routes/AppRoutes';
import Login from './pages/Login/Login';
import ConfirmReturnModal from './components/winnings/ConfirmReturnModal';
import TicketQrModal from './components/winnings/TicketQrModal';
import TicketVerificationChatModal from './components/chat/TicketVerificationChatModal';
import TicketVerificationBotModal from './components/chat/TicketVerificationBotModal';
import ProfileSettingsModal from './components/common/ProfileSettingsModal';
import HrApprovalModal from './components/winnings/HrApprovalModal';
import AgentMascotAvatar from './components/chat/AgentMascotAvatar';
import { notificationService } from './services/notificationService';
import { systemService } from './services/systemService';
import { startSettlementReminderCron } from './services/settlementReminderService';
import { useGlobalPresence } from './hooks/useGlobalPresence';
import { proxyFetch, fetchUnclaimedReceiptsViaProxy } from './services/proxyClient';
import {
  isIliganAllowedSupervisor,
  isIliganSetAAllowedSupervisor,
  isLalaOfficeAllowedSupervisor,
  isBaloiOfficeAllowedSupervisor,
  isLandasanOfficeAllowedSupervisor,
  isParangOfficeAllowedSupervisor,
  isNKabuntalanOfficeAllowedSupervisor,
  isNorthUpiOfficeAllowedSupervisor,
  isSouthUpiOfficeAllowedSupervisor,
  isDosAwangOfficeAllowedSupervisor,
  isMagsurOfficeAllowedSupervisor,
  isCotabatoOfficeAllowedSupervisor,
  isMandaueOfficeAllowedSupervisor,
  isAnyAllowedSupervisor,
  isAllowedSupervisorForOffice
} from './services/supervisorService';
import { initAntiInspectLockdown, enforceLockdownOnNavigation } from './security/antiInspect';

const DEFAULT_COMMISSIONS = {
  adminPercent: 50,
  agentPercent: 30,
  staffPercent: 10,
  collectorPercent: 10
};

export default function App() {
  // Silent Anti-Inspect Lockdown Activation (Blocks contextmenu, F12, DevTools shortcuts without any UI overlay)
  useEffect(() => {
    const cleanup = initAntiInspectLockdown();
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  // Persistent Authentication State
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('stl_user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.username && parsed.role) {
          return parsed;
        }
      }
    } catch {
      // Safe fallback
    }
    return null;
  });

  // Dynamic Settings from Database
  const [gatewayConfig, setGatewayConfig] = useState(null);
  const [gatewayEndpoints, setGatewayEndpoints] = useState([]);
  const [selectedEndpointFilter, setSelectedEndpointFilter] = useState('ALL');
  const [commissionConfig, setCommissionConfig] = useState(DEFAULT_COMMISSIONS);
  const [userFeaturesConfig, setUserFeaturesConfig] = useState({
    default_copy_transaction: false,
    default_qr_modal: false,
    default_hide_trans_id: false,
    users: {}
  });

  // Dashboard Navigation & Filters
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedTab = localStorage.getItem('stl_active_tab');
      if (savedTab) return savedTab;
      const stored = localStorage.getItem('stl_user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && isSuperAdminRole(parsed.role)) return 'superadmin';
      }
    } catch { }
    return 'unclaimed';
  });
  const todayStr = getLocalDateString();
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [data, setData] = useState([]);
  const [returnedData, setReturnedData] = useState([]);

  const liveClaimedTransactionIds = useMemo(() => {
    const ids = new Set();
    const addIfClaimed = (r) => {
      if (!r) return;
      const isClaimedFlag = Boolean(
        r.isClaim == 1 || r.isClaim === '1' || r.isClaim === true || r.isClaim === 'true' ||
        r.is_claim == 1 || r.is_claim === '1' || r.is_claim === true || r.is_claim === 'true' ||
        r.is_claimed == 1 || r.is_claimed === '1' || r.is_claimed === true || r.is_claimed === 'true' ||
        r.isClaimed == 1 || r.isClaimed === '1' || r.isClaimed === true || r.isClaimed === 'true' ||
        (r.claimDate && String(r.claimDate).trim() !== '' && r.claimDate !== 'null') ||
        (r.claim_date && String(r.claim_date).trim() !== '' && r.claim_date !== 'null') ||
        (r.claimed_at && String(r.claimed_at).trim() !== '' && r.claimed_at !== 'null') ||
        (r.claimedAt && String(r.claimedAt).trim() !== '' && r.claimedAt !== 'null') ||
        parseFloat(r.paidAmount ?? r.paid_amount ?? 0) > 0 ||
        r.status === 'CLAIMED' || r.claim_status === 'CLAIMED' || r.is_already_claimed
      );
      if (isClaimedFlag) {
        const cleanTid = getTicketTransId(r);
        const rawTid = String(r.transactionId || r.transId || r.receipt_no || r.ticket_no || '').trim();
        [cleanTid, rawTid].forEach(t => {
          if (t) {
            ids.add(t);
            ids.add(t.toUpperCase());
            ids.add(t.toLowerCase());
          }
        });
      }
    };

    if (data && data.length) {
      data.forEach(addIfClaimed);
    }
    if (returnedData && returnedData.length) {
      returnedData.forEach(addIfClaimed);
    }
    return ids;
  }, [data, returnedData]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [showDailyTable, setShowDailyTable] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Image Capture States
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Auto-open Profile Settings Modal if password reset token (pw_token) is present in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pw_token')) {
      setIsProfileModalOpen(true);
    }
  }, []);

  // Direct HR Inactive Teller Status Approval via Email Link
  const [hrApprovalTicketId, setHrApprovalTicketId] = useState(null);
  const [hrApprovalEmail, setHrApprovalEmail] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hrTransId = params.get('hr_approval_transId') || params.get('hr_transId') || params.get('hr_token') || params.get('ticket_id') || params.get('transId');
    const hrEmail = params.get('hr_email') || params.get('email');
    if (hrTransId) {
      setHrApprovalTicketId(hrTransId.trim());
      if (hrEmail) setHrApprovalEmail(hrEmail.trim());
    }
  }, []);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrModalTicket, setQrModalTicket] = useState(null);
  const [copiedTransIds, setCopiedTransIds] = useState(() => {
    try {
      const saved = localStorage.getItem('stl_copied_trans_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [openedQrTransIds, setOpenedQrTransIds] = useState(() => new Set());
  const [isCapturingImage, setIsCapturingImage] = useState(null);
  const [copiedSupervisorKey, setCopiedSupervisorKey] = useState(null);
  const [copiedSupervisorKeys, setCopiedSupervisorKeys] = useState(() => {
    try {
      const saved = localStorage.getItem('stl_copied_supervisor_keys');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Persist copied sets in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('stl_copied_trans_ids', JSON.stringify(Array.from(copiedTransIds)));
    } catch { }
  }, [copiedTransIds]);

  useEffect(() => {
    try {
      localStorage.setItem('stl_copied_supervisor_keys', JSON.stringify(Array.from(copiedSupervisorKeys)));
    } catch { }
  }, [copiedSupervisorKeys]);

  const [selectedSettlementTicketId, setSelectedSettlementTicketId] = useState('');

  // Real-time Ticket Verification Multi-Chat & Bot States
  const [openChats, setOpenChats] = useState([]);
  const [isBotOpen, setIsBotOpen] = useState(false);
  const [pendingTicketsChatCount, setPendingTicketsChatCount] = useState(0);

  // Real-time Global Presence State
  const { onlineUserIds } = useGlobalPresence(currentUser);

  // In-App Heads-Up Notification Banner Popup State (Mobile & Desktop)
  const [activeNotificationPopup, setActiveNotificationPopup] = useState(null);
  const activePopupTimerRef = useRef(null);

  const triggerNotificationPopup = useCallback((notif) => {
    if (activePopupTimerRef.current) {
      clearTimeout(activePopupTimerRef.current);
    }
    setActiveNotificationPopup(notif);
    activePopupTimerRef.current = setTimeout(() => {
      setActiveNotificationPopup(null);
    }, 6000);
  }, []);

  // System Notifications State (Audit Trail & Activity Logs Only)
  const [notifications, setNotifications] = useState(() => {
    try {
      const userKey = currentUser?.id || currentUser?.username || 'default';
      const saved = localStorage.getItem(`stl_notifications_${userKey}`);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      const cleaned = parsed.filter(n => n.type !== 'chat');
      try {
        localStorage.setItem(`stl_notifications_${userKey}`, JSON.stringify(cleaned));
      } catch { }
      return cleaned;
    } catch {
      return [];
    }
  });

  const appendNotification = useCallback((notif) => {
    if (!notif) return;
    const userKey = currentUser?.id || currentUser?.username || 'default';
    setNotifications((prev) => {
      const filtered = prev.filter(n => n.id !== notif.id);
      const updated = [notif, ...filtered].slice(0, 60);
      try {
        localStorage.setItem(`stl_notifications_${userKey}`, JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
      return updated;
    });
  }, [currentUser]);

  const handleMarkNotificationRead = useCallback((notifId) => {
    const userKey = currentUser?.id || currentUser?.username || 'default';
    setNotifications((prev) => {
      const updated = prev.map(n => n.id === notifId ? { ...n, read: true } : n);
      try {
        localStorage.setItem(`stl_notifications_${userKey}`, JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
      return updated;
    });
  }, [currentUser]);

  const handleMarkAllNotificationsRead = useCallback((notifId) => {
    const userKey = currentUser?.id || currentUser?.username || 'default';
    setNotifications((prev) => {
      const updated = prev.map(n => ({ ...n, read: true }));
      try {
        localStorage.setItem(`stl_notifications_${userKey}`, JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
      return updated;
    });
  }, [currentUser]);

  const handleClearNotifications = useCallback(() => {
    const userKey = currentUser?.id || currentUser?.username || 'default';
    setNotifications([]);
    try {
      localStorage.removeItem(`stl_notifications_${userKey}`);
    } catch (e) {
      console.warn(e);
    }
  }, [currentUser]);

  // Automated Cron Job: Periodically evaluates active settlement installment due dates and dispatches reminder notifications
  useEffect(() => {
    if (!currentUser) return;

    const stopCron = startSettlementReminderCron({
      currentUser,
      appendNotification,
      triggerNotificationPopup,
      intervalMs: 30 * 60 * 1000 // Run every 30 minutes
    });

    return () => {
      stopCron();
    };
  }, [currentUser, appendNotification, triggerNotificationPopup]);

  const isSuperAdmin = isSuperAdminRole(currentUser?.role);
  const isSSR = isSSRRole(currentUser?.role);

  const handleOpenTicketChat = useCallback((contact) => {
    const targetContact = contact || {
      id: 'group-all-branches-ssr',
      name: 'All Branches SSR Desk',
      sub_office: 'All',
      isGroup: true,
      created_by: 'Mandaue Central'
    };
    setOpenChats((prev) => {
      const targetKey = targetContact.id || targetContact.username;
      const exists = prev.find((c) => (c.id || c.username) === targetKey);
      if (exists) {
        // Bring to front
        return [targetContact, ...prev.filter((c) => (c.id || c.username) !== targetKey)];
      }
      // Allow up to 4 simultaneous docked chat windows
      return [targetContact, ...prev.slice(0, 3)];
    });
    if (currentUser) {
      const userKey = currentUser.id || currentUser.username || 'user';
      localStorage.setItem(`stl_chat_last_read_${userKey}`, new Date().toISOString());
    }
    setPendingTicketsChatCount(0);
  }, [currentUser]);

  // Sync Unread Count to App Icon Badge & Browser Tab Title
  const totalUnreadCount = useMemo(() => {
    const unreadNotifs = (notifications || []).filter(n => !n.read).length;
    return unreadNotifs + (pendingTicketsChatCount || 0);
  }, [notifications, pendingTicketsChatCount]);

  useEffect(() => {
    notificationService.setAppBadge(totalUnreadCount);
    notificationService.updateTabTitle(totalUnreadCount);
  }, [totalUnreadCount]);

  // Handle incoming notification clicks (Service Worker, browser push events, or action buttons)
  useEffect(() => {
    notificationService.initServiceWorker();
    const unsubscribe = notificationService.onNotificationAction((payload, action) => {
      if (!payload) return;
      if (payload.type === 'CHAT_MESSAGE' || action === 'open_chat') {
        if (payload.roomId) {
          handleOpenTicketChat({
            id: payload.roomId,
            name: payload.senderName || 'Chat Room',
            sub_office: payload.subOffice || '',
            isGroup: String(payload.roomId).startsWith('group-')
          });
        } else {
          handleOpenTicketChat({
            id: payload.senderId || payload.senderName,
            username: payload.senderName,
            full_name: payload.senderName,
            sub_office: payload.subOffice || ''
          });
        }
      } else if (payload.type === 'AUDIT_LOG' || action === 'view_audit') {
        setActiveTab('audit_logs');
      }
    });
    return () => unsubscribe();
  }, [handleOpenTicketChat]);



  const handleNavigateToSettlement = (ticketOrId) => {
    const transId = typeof ticketOrId === 'string'
      ? ticketOrId
      : (ticketOrId?.transactionId || ticketOrId?.transId || ticketOrId?.receipt_no || '');
    setSelectedSettlementTicketId(transId);
    setActiveTab('settlement');
  };

  // Chat room scoping: whether the current user belongs to the room a message was
  // posted in. Prevents unread counts / popups leaking across unrelated rooms.
  const isUserInChatRoom = (msg, cu) => {
    if (!cu) return false;
    const myId = String(cu.id || '').toLowerCase().trim();
    const myUsername = String(cu.username || '').toLowerCase().trim();
    const myName = String(cu.full_name || cu.fullName || '').toLowerCase().trim();

    const roomId = String(msg.room_id || msg.ocr_data?.roomId || '').toLowerCase().trim();
    const isGroup = Boolean(msg.ocr_data?.isGroup) || roomId.startsWith('group-');

    if (isGroup) {
      // Default "All Branches SSR Desk" is open to all active accounts
      if (roomId === 'group-all-branches-ssr') return true;

      // Custom group membership mirrors localStorage state written by the messenger
      let groups = [];
      try {
        groups = JSON.parse(localStorage.getItem('stl_custom_chat_groups') || '[]');
      } catch { /* ignore */ }
      const group = groups.find((g) => String(g.id || '').toLowerCase().trim() === roomId);
      if (group) {
        const officeMatch = group.sub_office === 'All' || (cu.sub_office && group.sub_office === cu.sub_office);
        const memberMatch = (group.member_ids || []).some((mid) => {
          const m = String(mid || '').toLowerCase().trim();
          return m && (m === myId || m === myUsername || m === myName);
        });
        return officeMatch || memberMatch;
      }

      // Unknown/legacy group room: conservative sub-office scoping
      const msgOffice = String(msg.sub_office || '').toLowerCase().trim();
      const myOffice = String(cu.sub_office || '').toLowerCase().trim();
      return !msgOffice || msgOffice === 'all' || (myOffice && msgOffice === myOffice);
    }

    // Direct 1-on-1: I belong when I am the addressed recipient
    const rId = String(msg.recipient_id || msg.ocr_data?.recipient_id || '').toLowerCase().trim();
    const rName = String(msg.recipient_name || msg.ocr_data?.recipient_name || '').toLowerCase().trim();
    if (rId || rName) {
      return (rId && (rId === myId || rId === myUsername || rId === myName)) ||
        (rName && (rName === myId || rName === myUsername || rName === myName));
    }

    // Legacy rows without recipient indexing: attribute via the room id
    return Boolean(roomId) && (roomId === myId || roomId === myUsername);
  };

  const fetchPendingChatCount = useCallback(async () => {
    if (!currentUser) return;
    try {
      const userKey = currentUser.id || currentUser.username || 'user';
      const lastRead = localStorage.getItem(`stl_chat_last_read_${userKey}`) || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const currentUserName = (currentUser.full_name || currentUser.username || '').trim().toLowerCase();
      const currentUserId = currentUser.id;

      // Query unread chats sent by others or pending verification
      const { data, error } = await supabase
        .from('ticket_verification_chats')
        .select('id, sender_id, sender_name, recipient_id, recipient_name, room_id, sub_office, ocr_data, verification_status, created_at')
        .gt('created_at', lastRead);

      if (!error && Array.isArray(data)) {
        const unreadCount = data.filter(msg => {
          // Only count messages from rooms the current user actually belongs to
          if (!isUserInChatRoom(msg, currentUser)) return false;
          const isSender = (currentUserId && msg.sender_id === currentUserId) ||
            (msg.sender_name && String(msg.sender_name).trim().toLowerCase() === currentUserName);
          return !isSender || msg.verification_status === 'PENDING';
        }).length;
        setPendingTicketsChatCount(unreadCount);
      } else {
        const { count } = await supabase
          .from('ticket_verification_chats')
          .select('*', { count: 'exact', head: true })
          .eq('verification_status', 'PENDING');
        if (typeof count === 'number') {
          setPendingTicketsChatCount(count);
        }
      }
    } catch {
      // ignore
    }
  }, [currentUser]);


  // Load dynamic settings from system_settings table via cached systemService
  const loadSystemSettings = useCallback(async (force = false) => {
    try {
      const sData = await systemService.fetchSettings(force);
      if (sData && sData.length) {
        let loadedEndpoints = [];
        let loadedConfig = null;

        sData.forEach((row) => {
          if (!row.value) return;
          let parsed = row.value;
          while (typeof parsed === 'string') {
            try {
              const next = JSON.parse(parsed);
              if (next === parsed) break;
              parsed = next;
            } catch { break; }
          }

          if (row.key === 'commission_config' || row.key === 'commission_rates') {
            setCommissionConfig(parsed);
          } else if (row.key === 'sub_offices') {
            // Managed in branch registry
          } else if (Array.isArray(parsed) && parsed.length > 0 && parsed.some(e => e && (e.baseUrl || e.token || e.name))) {
            loadedEndpoints = parsed;
            setGatewayEndpoints(parsed);
            const defaultEp = parsed.find(e => e.is_default && e.is_active !== false) || parsed.find(e => e.is_active !== false) || parsed[0];
            if (defaultEp && defaultEp.baseUrl) {
              loadedConfig = {
                baseUrl: defaultEp.baseUrl,
                token: defaultEp.token || '',
                isClaim: defaultEp.isClaim ?? 0
              };
              setGatewayConfig(loadedConfig);
            }
          } else if (row.key === 'user_feature_permissions' || row.key === 'user_features_config') {
            if (parsed && typeof parsed === 'object') {
              setUserFeaturesConfig({
                default_copy_transaction: parsed.default_copy_transaction === true,
                default_qr_modal: parsed.default_qr_modal === true,
                default_hide_trans_id: parsed.default_hide_trans_id === true,
                users: parsed.users || {}
              });
            }
          } else if (parsed && typeof parsed === 'object' && parsed.baseUrl && !loadedConfig) {
            loadedConfig = parsed;
            setGatewayConfig(parsed);
          }
        });

        return { loadedEndpoints, loadedConfig };
      }
      return null;
    } catch (err) {
      console.warn('Failed to load system settings:', err);
      return null;
    }
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Network Traffic Optimization: In-flight guard, debounced realtime & cache
  const isFetchingLiveRef = useRef(false);
  // Short-TTL in-memory cache for the Stage-2 claimed-tickets chunk fetches.
  // Collapses the duplicate "isClaim=1&from..to.." requests that fire when
  // multiple fetchData triggers overlap (initial load, filter change, online,
  // sync buttons, save/HR handlers) or when gateway configs share a base URL.
  const claimedChunkCacheRef = useRef(new Map());
  const CLAIMED_CHUNK_TTL_MS = 90 * 1000;
  const memoryCacheRef = useRef({ key: '', timestamp: 0, data: [] });
  const initialPageFetchDoneRef = useRef(false);
  const inFlightFetchPromiseRef = useRef(null);
  const realtimeDebounceTimerRef = useRef(null);
  const chatEventDebounceRef = useRef(null);

  const fetchReturnedFromSupabase = useCallback(async () => {
    try {
      let query = supabase
        .from('returned_winnings')
        .select('*');

      // If user is a branch user (Unclaimed Specialist or SSR), filter returned winnings by their assigned sub-office
      const isRestrictedBranchUser = !isAdminRole(currentUser?.role) && currentUser?.sub_office && currentUser.sub_office !== 'All';
      if (isRestrictedBranchUser) {
        query = query.ilike('sub_office', currentUser.sub_office);
      }

      const { data: sData, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      if (sData) setReturnedData(sData);
    } catch (err) {
      console.warn("Returned winnings fetch:", err.message);
    }
  }, [currentUser]);

  const handleTicketVerifiedFromChat = useCallback(async (transId) => {
    if (transId) {
      showToast(`Ticket ${transId} verified & auto-cleared from pending chat queue!`);
      await fetchReturnedFromSupabase();
      fetchPendingChatCount();
    }
  }, [fetchReturnedFromSupabase, fetchPendingChatCount]);

  // Fetch Winning Numbers from Central Live Gateway
  // Fetch Winning Numbers from Central Live Gateway with High-Speed Progressive Sync
  const fetchData = useCallback(async (force = false, customFrom = null, customTo = null, endpointsOverride = null, configOverride = null) => {
    // Deduplicate in-flight requests unless explicitly forced
    if (isFetchingLiveRef.current && !force && inFlightFetchPromiseRef.current) {
      return inFlightFetchPromiseRef.current;
    }
    if (isFetchingLiveRef.current && !force) return;

    const today = getLocalDateString();
    const apiFromDate = parseToDateString(customFrom !== null && customFrom !== undefined ? customFrom : fromDate) || today;
    const apiToDate = parseToDateString(customTo !== null && customTo !== undefined ? customTo : toDate) || today;

    const epsToUse = (endpointsOverride && endpointsOverride.length > 0) ? endpointsOverride : gatewayEndpoints;
    const cfgToUse = configOverride || gatewayConfig;

    const cacheKey = `${selectedEndpointFilter}_${currentUser?.sub_office || 'All'}_${apiFromDate}_${apiToDate}`;
    const now = Date.now();

    // 1. Fast Volatile Memory Cache (60s TTL) - Strictly memory-only, no localStorage
    if (!force && memoryCacheRef.current.key === cacheKey && (now - memoryCacheRef.current.timestamp) < 60000 && memoryCacheRef.current.data?.length > 0) {
      setData(memoryCacheRef.current.data);
      setLoading(false);
      return;
    }

    isFetchingLiveRef.current = true;
    setLoading(true);
    setErrorMsg(null);

    try {
      const activeEndpoints = (epsToUse && epsToUse.length > 0)
        ? epsToUse.filter(e => e && e.is_active !== false && e.baseUrl)
        : ((gatewayEndpoints || []).filter(e => e && e.is_active !== false && e.baseUrl));

      let targetEndpoints = [];

      if (epsToUse && epsToUse.length > 0) {
        // Branch personnel (Unclaimed Specialists & SSR) are strictly restricted to their assigned sub-office
        // Only Centralized Admins have full access to switch between all sub-offices
        const isRestrictedBranchUser = !isAdminRole(currentUser?.role) && currentUser?.sub_office && currentUser.sub_office !== 'All';

        if (isRestrictedBranchUser) {
          const userSub = String(currentUser.sub_office).toLowerCase().trim();
          const isUserMandaue = userSub.includes('mandaue');
          const match = activeEndpoints.find(e => {
            if (!e.sub_office && !e.name) return false;
            const epLabel = (e.sub_office || e.name || '').toLowerCase();
            if (isUserMandaue && (epLabel.includes('mandaue') || (e.baseUrl || '').toLowerCase().includes('stl-mandaue'))) {
              return true;
            }
            const epOffices = (e.sub_office || '').split(',').map(s => s.trim().toLowerCase());
            return epOffices.includes(userSub) || epOffices.some(eo => eo.includes(userSub) || userSub.includes(eo) || (userSub.includes('cotabato') && eo.includes('cotabato')) || (userSub.includes('set b') && eo.includes('set b')) || (userSub.includes('set a') && eo.includes('set a')) || (userSub.includes('landasan') && eo.includes('landasan')) || (userSub.includes('parang') && eo.includes('parang')) || (userSub.includes('kabuntalan') && eo.includes('kabuntalan')) || ((userSub.includes('south') && userSub.includes('upi')) && (eo.includes('south') && eo.includes('upi'))) || (((userSub.includes('north') && userSub.includes('upi')) || (userSub.includes('upi') && !userSub.includes('south'))) && ((eo.includes('north') && eo.includes('upi')) || (eo.includes('upi') && !eo.includes('south')))) || ((userSub.includes('awang') || userSub.includes('dos')) && (eo.includes('awang') || eo.includes('dos'))) || ((userSub.includes('magsur') || (userSub.includes('maguindanao') && userSub.includes('sur'))) && (eo.includes('magsur') || (eo.includes('maguindanao') && eo.includes('sur')))));
          });
          const fallbackEp = activeEndpoints.find(e => e.sub_office === 'All') || activeEndpoints[0];
          targetEndpoints = match ? [{ ...match, requestedSubOffice: currentUser.sub_office }] : (fallbackEp ? [{ ...fallbackEp, requestedSubOffice: currentUser.sub_office }] : []);
        } else {
          if (selectedEndpointFilter !== 'ALL') {
            const parts = selectedEndpointFilter.split('__');
            const resolvedId = parts[0];
            const requestedSubOffice = parts[1] || '';
            const match = activeEndpoints.find(e => e.id === resolvedId);
            targetEndpoints = match ? [{ ...match, requestedSubOffice }] : activeEndpoints;
          } else {
            targetEndpoints = activeEndpoints;
          }
        }
      } else if (cfgToUse && cfgToUse.baseUrl) {
        targetEndpoints = [cfgToUse];
      }

      if (targetEndpoints.length === 0) {
        setData([]);
        setLoading(false);
        return;
      }

      const globalFallbackToken = (
        gatewayConfig?.token?.trim() ||
        activeEndpoints.find(e => e.token?.trim())?.token?.trim() ||
        gatewayEndpoints.find(e => e.token?.trim())?.token?.trim() ||
        ''
      );

      // Helper to build clean endpoint fetch configurations
      const endpointConfigs = targetEndpoints.map(cfg => {
        let cleanBaseUrl = cfg.baseUrl.trim().replace(/\/+$/, '');
        let targetUrl = cleanBaseUrl;
        if (!targetUrl.toLowerCase().includes('unclaimedreceipts')) {
          if (targetUrl.toLowerCase().endsWith('/api')) {
            targetUrl = `${targetUrl}/accountant/UnclaimedReceipts`;
          } else {
            targetUrl = `${targetUrl}/api/accountant/UnclaimedReceipts`;
          }
        }

        const queryGlue = targetUrl.includes('?') ? '&' : '?';
        const rawToken = (cfg.token || '').trim() || globalFallbackToken;
        const authHeader = rawToken ? (rawToken.toLowerCase().startsWith('bearer ') ? rawToken : `Bearer ${rawToken}`) : '';

        const endpointLabel = (cfg.sub_office || cfg.name || '').toLowerCase();
        const isIliganEndpoint = endpointLabel.includes('iligan') ||
          (cfg.baseUrl || '').toLowerCase().includes('stl-ldn-api');

        let fallbackSubOffice = cfg.requestedSubOffice || (cfg.sub_office && cfg.sub_office !== 'All' ? cfg.sub_office : 'Mandaue Central');
        let isSetA = false;
        let isLala = false;
        let isBaloi = false;
        let isLandasan = false;
        let isParang = false;
        let isNKabuntalan = false;
        let isNorthUpi = false;
        let isSouthUpi = false;
        let isDosAwang = false;
        let isMagsur = false;
        let isCotabato = false;
        let isSharedLandasanParang = false;

        const epSubOffice = (cfg.sub_office || '').toLowerCase();
        const epName = (cfg.name || '').toLowerCase();

        if (cfg.requestedSubOffice) {
          const req = cfg.requestedSubOffice.toLowerCase();
          const reqIsSouth = (req.includes('south') && req.includes('upi')) || req.includes('southupi');
          const reqIsNorth = (req.includes('north') && req.includes('upi')) || (req.includes('upi') && !req.includes('south'));

          if (req.includes('cotabato')) {
            isCotabato = true;
            fallbackSubOffice = 'Cotabato Office';
          } else if (req.includes('magsur') || (req.includes('maguindanao') && req.includes('sur'))) {
            isMagsur = true;
            fallbackSubOffice = 'MAGSUR OFFICE';
          } else if (req.includes('awang') || req.includes('dos')) {
            isDosAwang = true;
            fallbackSubOffice = 'DOS/AWANG OFFICE';
          } else if (reqIsSouth) {
            isSouthUpi = true;
            fallbackSubOffice = 'SOUTH UPI';
          } else if (reqIsNorth) {
            isNorthUpi = true;
            fallbackSubOffice = 'NORTH UPI SUB OFFICE';
          } else if (req.includes('kabuntalan')) {
            isNKabuntalan = true;
            fallbackSubOffice = 'N-KABUNTALAN SUB OFFICE';
          } else if (req.includes('parang')) {
            isParang = true;
            fallbackSubOffice = 'PARANG SUB OFFICE';
          } else if (req.includes('landasan')) {
            isLandasan = true;
            fallbackSubOffice = 'LANDASAN OFFICE';
          }
        } else {
          const hasLandasan = epSubOffice.includes('landasan') || epName.includes('landasan');
          const hasParang = epSubOffice.includes('parang') || epName.includes('parang');
          const hasKabuntalan = epSubOffice.includes('kabuntalan') || epName.includes('kabuntalan');
          const hasCotabato = epSubOffice.includes('cotabato') || epName.includes('cotabato') || (cfg.baseUrl || '').toLowerCase().includes('stl-cotabato-api');
          const hasMagsur = epSubOffice.includes('magsur') || (epSubOffice.includes('maguindanao') && epSubOffice.includes('sur')) || epName.includes('magsur') || (epName.includes('maguindanao') && epName.includes('sur'));
          const hasDosAwang = epSubOffice.includes('awang') || epSubOffice.includes('dos') || epName.includes('awang') || epName.includes('dos');
          const hasSouthUpi = (epSubOffice.includes('south') && epSubOffice.includes('upi')) || epSubOffice.includes('southupi') || (epName.includes('south') && epName.includes('upi')) || epName.includes('southupi');
          const hasNorthUpi = !hasSouthUpi && (epSubOffice.includes('upi') || epName.includes('upi'));

          if (hasCotabato) {
            isCotabato = true;
            fallbackSubOffice = 'Cotabato Office';
          } else if (hasMagsur) {
            isMagsur = true;
            fallbackSubOffice = 'MAGSUR OFFICE';
          } else if (hasDosAwang) {
            isDosAwang = true;
            fallbackSubOffice = 'DOS/AWANG OFFICE';
          } else if (hasSouthUpi) {
            isSouthUpi = true;
            fallbackSubOffice = 'SOUTH UPI';
          } else if (hasNorthUpi) {
            isNorthUpi = true;
            fallbackSubOffice = 'NORTH UPI SUB OFFICE';
          } else if (hasKabuntalan) {
            isNKabuntalan = true;
            fallbackSubOffice = 'N-KABUNTALAN SUB OFFICE';
          } else if (hasLandasan && hasParang) {
            isSharedLandasanParang = true;
          } else if (hasLandasan) {
            isLandasan = true;
            fallbackSubOffice = 'LANDASAN OFFICE';
          } else if (hasParang) {
            isParang = true;
            fallbackSubOffice = 'PARANG SUB OFFICE';
          }
        }

        if (isIliganEndpoint) {
          if (cfg.requestedSubOffice) {
            const req = cfg.requestedSubOffice.toLowerCase();
            isSetA = req.includes('set a');
            isLala = req.includes('lala');
            isBaloi = req.includes('baloi');
            fallbackSubOffice = cfg.requestedSubOffice;
          } else {
            isSetA = endpointLabel.includes('set a');
            isLala = endpointLabel.includes('lala');
            isBaloi = endpointLabel.includes('baloi');
            if (!cfg.sub_office || cfg.sub_office === 'All' || endpointLabel === 'stl-ldn') {
              fallbackSubOffice = isBaloi ? 'BALOI OFFICE' : (isLala ? 'LALA OFFICE' : (isSetA ? 'ILIGAN SET A' : 'ILIGAN SET B'));
            }
          }
        }

        return {
          cfg,
          targetUrl,
          queryGlue,
          authHeader,
          isIliganEndpoint,
          isSetA,
          isLala,
          isBaloi,
          isLandasan,
          isParang,
          isNKabuntalan,
          isNorthUpi,
          isSouthUpi,
          isDosAwang,
          isMagsur,
          isCotabato,
          isSharedLandasanParang,
          fallbackSubOffice
        };
      });

      // Filter function to strictly restrict all not related supervisors
      const filterOfficeSupervisors = (arr, epMeta) => {
        if (!arr || !Array.isArray(arr)) return [];
        const targetOffice = epMeta.requestedSubOffice || epMeta.fallbackSubOffice || epMeta.cfg?.sub_office || '';
        const offLower = targetOffice.toLowerCase();

        if (epMeta.isCotabato || offLower.includes('cotabato') || (epMeta.cfg?.baseUrl || '').toLowerCase().includes('stl-cotabato-api')) {
          return arr.filter(item => isCotabatoOfficeAllowedSupervisor(item));
        }
        if (epMeta.isMagsur || offLower.includes('magsur') || (offLower.includes('maguindanao') && offLower.includes('sur'))) {
          return arr.filter(item => isMagsurOfficeAllowedSupervisor(item));
        }
        if (epMeta.isDosAwang || offLower.includes('awang') || offLower.includes('dos')) {
          return arr.filter(item => isDosAwangOfficeAllowedSupervisor(item));
        }
        if (epMeta.isSouthUpi || ((offLower.includes('south') && offLower.includes('upi')) || offLower.includes('southupi'))) {
          return arr.filter(item => isSouthUpiOfficeAllowedSupervisor(item));
        }
        if (epMeta.isNorthUpi || (offLower.includes('north') && offLower.includes('upi')) || (offLower.includes('upi') && !offLower.includes('south'))) {
          return arr.filter(item => isNorthUpiOfficeAllowedSupervisor(item));
        }
        if (epMeta.isNKabuntalan || offLower.includes('kabuntalan')) {
          return arr.filter(item => isNKabuntalanOfficeAllowedSupervisor(item));
        }
        if (epMeta.isLandasan || (offLower.includes('landasan') && !offLower.includes('parang'))) {
          return arr.filter(item => isLandasanOfficeAllowedSupervisor(item));
        }
        if (epMeta.isParang || (offLower.includes('parang') && !offLower.includes('landasan'))) {
          return arr.filter(item => isParangOfficeAllowedSupervisor(item));
        }
        if (epMeta.isSharedLandasanParang || (offLower.includes('landasan') && offLower.includes('parang'))) {
          return arr.filter(item => isLandasanOfficeAllowedSupervisor(item) || isParangOfficeAllowedSupervisor(item));
        }
        if (epMeta.isIliganEndpoint) {
          return arr.filter(item => {
            const uName = (item.username || item.supervisor || item.user || '').toLowerCase().trim();
            if (epMeta.isBaloi || offLower.includes('baloi')) return isBaloiOfficeAllowedSupervisor(uName);
            if (epMeta.isLala || offLower.includes('lala')) return isLalaOfficeAllowedSupervisor(uName);
            if (epMeta.isSetA || offLower.includes('set a')) return isIliganSetAAllowedSupervisor(uName);
            return isIliganAllowedSupervisor(uName);
          });
        }
        if (offLower.includes('mandaue') || (epMeta.cfg?.baseUrl || '').toLowerCase().includes('stl-mandaue')) {
          return arr.filter(item => isMandaueOfficeAllowedSupervisor(item));
        }
        // Endpoint serves multiple offices or 'All': restrict any item not belonging to ANY allowed supervisor
        return arr.filter(item => isAnyAllowedSupervisor(item));
      };

      // ─── STAGE 1: Fast Fetch Primary Unclaimed Records (isClaim=0) ────────────
      const fetchUnclaimedPromises = endpointConfigs.map(async (epMeta) => {
        const endpoint = epMeta.isIliganEndpoint ? 'ldn' : (epMeta.cfg?.name || epMeta.cfg?.sub_office || 'mandaue').toLowerCase();
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);

        try {
          const res = await fetchUnclaimedReceiptsViaProxy({
            isClaim: 0,
            from: apiFromDate,
            to: apiToDate,
            endpoint,
            targetUrl: epMeta.targetUrl,
            baseUrl: epMeta.cfg?.baseUrl,
            authHeader: epMeta.authHeader,
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (!res.ok) throw new Error(`[${epMeta.cfg.name || epMeta.cfg.sub_office || 'Gateway'}] HTTP ${res.status}`);
          const result = await res.json();
          const deepData = result?.data?.data || result?.data || result;
          let arr = Array.isArray(deepData) ? deepData : deepData && typeof deepData === 'object' ? [deepData] : [];
          arr = filterOfficeSupervisors(arr, epMeta);

          const endpointLabel = (epMeta.cfg?.sub_office || epMeta.cfg?.name || '').toLowerCase();
          const isMandaueEp = endpointLabel.includes('mandaue') || (epMeta.cfg?.baseUrl || '').toLowerCase().includes('stl-mandaue');
          return arr.map(item => {
            const resolvedSubOffice = isCotabatoOfficeAllowedSupervisor(item) || epMeta.isCotabato
              ? 'Cotabato Office'
              : isMagsurOfficeAllowedSupervisor(item) || epMeta.isMagsur
              ? 'MAGSUR OFFICE'
              : isDosAwangOfficeAllowedSupervisor(item) || epMeta.isDosAwang
                ? 'DOS/AWANG OFFICE'
                : isSouthUpiOfficeAllowedSupervisor(item) || epMeta.isSouthUpi
                ? 'SOUTH UPI'
                : isNorthUpiOfficeAllowedSupervisor(item) || epMeta.isNorthUpi
                  ? 'NORTH UPI SUB OFFICE'
                : isNKabuntalanOfficeAllowedSupervisor(item) || epMeta.isNKabuntalan
                  ? 'N-KABUNTALAN SUB OFFICE'
                : isLandasanOfficeAllowedSupervisor(item) || epMeta.isLandasan
                  ? 'LANDASAN OFFICE'
                  : isParangOfficeAllowedSupervisor(item) || epMeta.isParang
                    ? 'PARANG SUB OFFICE'
                    : isBaloiOfficeAllowedSupervisor(item) || epMeta.isBaloi
                      ? 'BALOI OFFICE'
                      : isLalaOfficeAllowedSupervisor(item) || epMeta.isLala
                        ? 'LALA OFFICE'
                        : isIliganSetAAllowedSupervisor(item) || epMeta.isSetA
                          ? 'ILIGAN SET A'
                          : isIliganAllowedSupervisor(item)
                            ? 'ILIGAN SET B'
                            : isMandaueOfficeAllowedSupervisor(item) || isMandaueEp
                              ? 'Mandaue City'
                              : (item.sub_office || epMeta.fallbackSubOffice || 'Mandaue City');

            return {
              ...item,
              isClaim: 0,
              sub_office: resolvedSubOffice
            };
          });
        } catch (err) {
          clearTimeout(timeoutId);
          throw err;
        }
      });

      const stage1Results = await Promise.allSettled(fetchUnclaimedPromises);
      const errors = [];
      const unclaimedCombined = stage1Results.flatMap((r, idx) => {
        if (r.status === 'fulfilled') return r.value;
        errors.push(r.reason?.message || `Gateway ${idx + 1} unreachable`);
        return [];
      });

      const seen = new Set();
      const uniqueUnclaimed = unclaimedCombined.filter((item, idx) => {
        const id = item.id || item.apiId || item._id;
        const key = id
          ? `${item.sub_office}::${id}`.toLowerCase()
          : `${item.sub_office}::${item.transactionId || item.transId || item.receipt_no || item.ticket_no}::${item.betNo || item.CombiNo}::${item.drawTime || item.draw}::${item.winAmount}::${idx}`.toLowerCase();
        return !seen.has(key) && seen.add(key);
      });

      // Instantly update UI with unclaimed ledger data & persist in volatile memory cache only
      memoryCacheRef.current = { key: cacheKey, timestamp: Date.now(), data: uniqueUnclaimed };
      setData(uniqueUnclaimed);
      setLoading(false); // Stop loading immediately once primary unclaimed data is ready!

      if (errors.length && uniqueUnclaimed.length === 0) {
        setErrorMsg(`Gateway connection warning: ${errors.join(', ')}`);
      }

      // ─── STAGE 2: Progressive Sync for Claimed Records (isClaim=1) ─────────────
      // Syncs claimed tickets in safe <= 7-day slices with bounded concurrency and
      // automatic bisection on HTTP 500 (prevents PHP 128MB OOM on high-volume gateways)
      (async () => {
        try {
          if (force) {
            claimedChunkCacheRef.current.clear();
          }

          // Direct Claim Sync Range: Automatically covers CURRENT MONTH and PREVIOUS MONTH
          const nowObj = new Date();
          const firstDayPrevMonth = new Date(nowObj.getFullYear(), nowObj.getMonth() - 1, 1);
          
          const parsedApiStart = new Date(apiFromDate);
          let effectiveClaimedStart = isNaN(parsedApiStart.getTime()) 
            ? firstDayPrevMonth 
            : (parsedApiStart < firstDayPrevMonth ? parsedApiStart : firstDayPrevMonth);

          // Only extend lookback for returnedData rows that are still missing claimDate
          if (Array.isArray(returnedData) && returnedData.length > 0) {
            returnedData.forEach(r => {
              if (r.claimDate) return;
              const dVal = r.drawDate || r.draw_date || r.created_at;
              if (dVal) {
                const pDate = new Date(dVal);
                if (!isNaN(pDate.getTime()) && pDate < effectiveClaimedStart) {
                  effectiveClaimedStart = pDate;
                }
              }
            });
          }

          const parsedApiEnd = new Date(apiToDate);
          const validEnd = isNaN(parsedApiEnd.getTime()) || parsedApiEnd < nowObj ? nowObj : parsedApiEnd;
          let currentStart = new Date(effectiveClaimedStart);

          const dateChunks = [];
          while (currentStart <= validEnd) {
            let chunkEnd = new Date(currentStart);
            chunkEnd.setDate(chunkEnd.getDate() + 6);
            if (chunkEnd > validEnd) chunkEnd = new Date(validEnd);
            dateChunks.push({
              from: getLocalDateString(currentStart),
              to: getLocalDateString(chunkEnd)
            });
            currentStart = new Date(chunkEnd);
            currentStart.setDate(currentStart.getDate() + 1);
          }

          const parseLocalDateStr = (str) => {
            const [y, m, d] = str.split('-').map(Number);
            return new Date(y, m - 1, d);
          };

          const fetchClaimedRange = async (epMeta, endpoint, endpointId, fromStr, toStr) => {
            const chunkCacheKey = `${endpointId}_1_${fromStr}_${toStr}`;
            const cacheHit = claimedChunkCacheRef.current.get(chunkCacheKey);
            if (cacheHit && (Date.now() - cacheHit.ts) < CLAIMED_CHUNK_TTL_MS) {
              return cacheHit.arr;
            }

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 15000);
            try {
              const res = await fetchUnclaimedReceiptsViaProxy({
                isClaim: 1,
                from: fromStr,
                to: toStr,
                endpoint,
                targetUrl: epMeta.targetUrl,
                baseUrl: epMeta.cfg?.baseUrl,
                authHeader: epMeta.authHeader,
                signal: controller.signal
              });
              clearTimeout(timeoutId);

              if (res.status >= 500 && fromStr < toStr) {
                const startDate = parseLocalDateStr(fromStr);
                const endDate = parseLocalDateStr(toStr);
                const diffDays = Math.round((endDate.getTime() - startDate.getTime()) / 86400000);
                if (diffDays >= 1) {
                  const midDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + Math.floor(diffDays / 2));
                  const nextDate = new Date(midDate.getFullYear(), midDate.getMonth(), midDate.getDate() + 1);
                  const leftArr = await fetchClaimedRange(epMeta, endpoint, endpointId, fromStr, getLocalDateString(midDate));
                  const rightArr = await fetchClaimedRange(epMeta, endpoint, endpointId, getLocalDateString(nextDate), toStr);
                  const combined = [...leftArr, ...rightArr];
                  claimedChunkCacheRef.current.set(chunkCacheKey, { ts: Date.now(), arr: combined });
                  return combined;
                }
              }

              if (!res.ok) return [];
              const result = await res.json();
              const deepData = result?.data?.data || result?.data || result;
              const rawArr = Array.isArray(deepData) ? deepData : deepData && typeof deepData === 'object' ? [deepData] : [];
              claimedChunkCacheRef.current.set(chunkCacheKey, { ts: Date.now(), arr: rawArr });
              return rawArr;
            } catch {
              clearTimeout(timeoutId);
              return [];
            }
          };

          const claimedTasks = endpointConfigs
            .filter((epMeta) => {
              const baseLower = (epMeta.cfg?.baseUrl || epMeta.targetUrl || '').toLowerCase();
              const labelLower = `${epMeta.cfg?.sub_office || ''} ${epMeta.cfg?.name || ''} ${epMeta.fallbackSubOffice || ''}`.toLowerCase();
              return !baseLower.includes('stl-cotabato-api') && !labelLower.includes('cotabato');
            })
            .flatMap((epMeta) => {
            const endpoint = epMeta.isIliganEndpoint ? 'ldn' : (epMeta.cfg?.name || epMeta.cfg?.sub_office || 'mandaue').toLowerCase();
            const endpointId = epMeta.cfg?.id || epMeta.cfg?.name || endpoint;
            return dateChunks.map((chunk) => async () => {
              const rawArr = await fetchClaimedRange(epMeta, endpoint, endpointId, chunk.from, chunk.to);

              const filtered = filterOfficeSupervisors(rawArr, epMeta);
              const endpointLabel = (epMeta.cfg?.sub_office || epMeta.cfg?.name || '').toLowerCase();
              const isMandaueEp = endpointLabel.includes('mandaue') || (epMeta.cfg?.baseUrl || '').toLowerCase().includes('stl-mandaue');
              return filtered.map(item => {
                const resolvedSubOffice = isCotabatoOfficeAllowedSupervisor(item) || epMeta.isCotabato
                  ? 'Cotabato Office'
                  : isMagsurOfficeAllowedSupervisor(item) || epMeta.isMagsur
                  ? 'MAGSUR OFFICE'
                  : isDosAwangOfficeAllowedSupervisor(item) || epMeta.isDosAwang
                    ? 'DOS/AWANG OFFICE'
                    : isSouthUpiOfficeAllowedSupervisor(item) || epMeta.isSouthUpi
                    ? 'SOUTH UPI'
                    : isNorthUpiOfficeAllowedSupervisor(item) || epMeta.isNorthUpi
                      ? 'NORTH UPI SUB OFFICE'
                    : isNKabuntalanOfficeAllowedSupervisor(item) || epMeta.isNKabuntalan
                      ? 'N-KABUNTALAN SUB OFFICE'
                    : isLandasanOfficeAllowedSupervisor(item) || epMeta.isLandasan
                      ? 'LANDASAN OFFICE'
                      : isParangOfficeAllowedSupervisor(item) || epMeta.isParang
                        ? 'PARANG SUB OFFICE'
                        : isBaloiOfficeAllowedSupervisor(item) || epMeta.isBaloi
                          ? 'BALOI OFFICE'
                          : isLalaOfficeAllowedSupervisor(item) || epMeta.isLala
                            ? 'LALA OFFICE'
                            : isIliganSetAAllowedSupervisor(item) || epMeta.isSetA
                              ? 'ILIGAN SET A'
                              : isIliganAllowedSupervisor(item)
                                ? 'ILIGAN SET B'
                                : isMandaueOfficeAllowedSupervisor(item) || isMandaueEp
                                  ? 'Mandaue City'
                                  : (item.sub_office || epMeta.fallbackSubOffice || 'Mandaue City');

                return {
                  ...item,
                  isClaim: 1,
                  sub_office: resolvedSubOffice
                };
              });
            });
          });

          // Bounded concurrency worker pool (max 3 concurrent gateway requests)
          const CLAIMED_CONCURRENCY = 3;
          const stage2Values = new Array(claimedTasks.length);
          let nextTaskIdx = 0;
          const runWorker = async () => {
            while (nextTaskIdx < claimedTasks.length) {
              const currentIdx = nextTaskIdx++;
              try {
                stage2Values[currentIdx] = await claimedTasks[currentIdx]();
              } catch {
                stage2Values[currentIdx] = [];
              }
            }
          };
          await Promise.all(
            Array.from({ length: Math.min(CLAIMED_CONCURRENCY, claimedTasks.length) }, () => runWorker())
          );
          const claimedCombined = stage2Values.flat();

          if (claimedCombined.length > 0) {
            // Auto-persist detected claim dates back into returned_winnings in Supabase & update local state
            if (Array.isArray(returnedData) && returnedData.length > 0) {
              const returnedTransMap = new Map();
              returnedData.forEach(r => {
                const tid = getTicketTransId(r);
                if (tid && !r.claimDate) {
                  returnedTransMap.set(tid.toLowerCase(), r);
                }
              });

              const updatedReturnedIds = new Set();
              claimedCombined.forEach(c => {
                const cTid = (getTicketTransId(c) || c.transactionId || '').toLowerCase();
                const matched = returnedTransMap.get(cTid);
                if (matched && c.claimDate) {
                  updatedReturnedIds.add(matched.id);
                  supabase.from('returned_winnings')
                    .update({ claimDate: c.claimDate, updated_at: new Date().toISOString() })
                    .eq('id', matched.id)
                    .then(() => {});
                }
              });

              if (updatedReturnedIds.size > 0) {
                setReturnedData(prev => prev.map(item => {
                  if (updatedReturnedIds.has(item.id)) {
                    const cTid = (getTicketTransId(item) || item.transactionId || '').toLowerCase();
                    const claimMatch = claimedCombined.find(c => (getTicketTransId(c) || c.transactionId || '').toLowerCase() === cTid && c.claimDate);
                    return {
                      ...item,
                      claimDate: claimMatch ? claimMatch.claimDate : item.claimDate,
                      isClaim: 1,
                      is_claim: 1,
                      isClaimed: 1
                    };
                  }
                  return item;
                }));
              }
            }

            setData(prev => {
              const combinedAll = [...prev, ...claimedCombined];
              const innerSeen = new Set();
              const mergedUnique = combinedAll.filter((item, idx) => {
                const id = item.id || item.apiId || item._id;
                const key = id
                  ? `${item.sub_office}::${id}`.toLowerCase()
                  : `${item.sub_office}::${item.transactionId || item.transId || item.receipt_no || item.ticket_no}::${item.betNo || item.CombiNo}::${item.drawTime || item.draw}::${item.winAmount}::${idx}`.toLowerCase();
                return !innerSeen.has(key) && innerSeen.add(key);
              });
              memoryCacheRef.current = { key: cacheKey, timestamp: Date.now(), data: mergedUnique };
              return mergedUnique;
            });
          }
        } catch (bgErr) {
          console.warn('Claimed tickets sync completed with warnings:', bgErr);
        }
      })();

    } catch (error) {
      setErrorMsg(error.message);
      setData([]);
    } finally {
      isFetchingLiveRef.current = false;
      inFlightFetchPromiseRef.current = null;
      setLoading(false);
    }
  }, [fromDate, toDate, selectedEndpointFilter, currentUser, gatewayConfig, gatewayEndpoints]);

  // App Lifecycle Catch-Up: Re-fetch pending items when tab gains visibility or network reconnects
  useEffect(() => {
    if (!currentUser) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchPendingChatCount();
        fetchReturnedFromSupabase();
        notificationService.updateServiceWorker();
      }
    };

    const handleOnline = () => {
      fetchPendingChatCount();
      fetchReturnedFromSupabase();
      if (gatewayEndpoints.length > 0 || gatewayConfig?.baseUrl) {
        fetchData(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [currentUser, fetchPendingChatCount, fetchReturnedFromSupabase, fetchData, gatewayEndpoints, gatewayConfig]);

  // Parallel Initial Load (Single-flight on page open)
  useEffect(() => {
    if (!currentUser) return;
    let isMounted = true;

    (async () => {
      if (isMounted) {
        const settingsRes = await loadSystemSettings();
        await Promise.allSettled([
          fetchReturnedFromSupabase(),
          fetchPendingChatCount(),
          fetchData(true, fromDate, toDate, settingsRes?.loadedEndpoints, settingsRes?.loadedConfig)
        ]);
        if (isMounted) {
          initialPageFetchDoneRef.current = true;
        }
      }
    })();

    return () => { isMounted = false; };
  }, [currentUser?.id || currentUser?.username]);

  // Re-fetch on filter changes (strictly after initial page open has finished)
  useEffect(() => {
    if (!currentUser) return;
    if (!initialPageFetchDoneRef.current) return;
    if (gatewayEndpoints.length > 0 || gatewayConfig?.baseUrl) {
      fetchData(false);
    }
  }, [fromDate, toDate, selectedEndpointFilter]);

  // REAL-TIME SUPABASE SUBSCRIPTION (Debounced to prevent query storms on high traffic)
  useEffect(() => {
    if (!currentUser) return;

    const channel = supabase
      .channel('realtime_returned_winnings_sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'returned_winnings'
        },
        (payload) => {
          // Debounce incoming network refetches (batches multiple rapid-fire updates into one query)
          if (realtimeDebounceTimerRef.current) {
            clearTimeout(realtimeDebounceTimerRef.current);
          }
          realtimeDebounceTimerRef.current = setTimeout(() => {
            fetchReturnedFromSupabase();
          }, 250);

          // Alert Staff & Admin in real-time when a deletion request is created by SSR
          if (
            payload.eventType === 'UPDATE' &&
            payload.new?.deletion_request_status === 'PENDING_ADMIN_APPROVAL' &&
            payload.old?.deletion_request_status !== 'PENDING_ADMIN_APPROVAL'
          ) {
            const role = String(currentUser.role || '').toLowerCase();
            const canApprove = role.includes('admin') || role.includes('staff') || role.includes('head') || role.includes('auditor');
            if (canApprove) {
              const reqBy = payload.new?.deletion_request_by || 'SSR';
              const tId = payload.new?.transactionId || payload.new?.batch_serial_no || 'Ticket';
              showToast(`⚠️ New Deletion Request: ${tId} by ${reqBy}`);
            }
          }

          // Alert SSR in real-time when their request is approved
          if (
            payload.eventType === 'DELETE' &&
            payload.old?.deletion_request_status === 'PENDING_ADMIN_APPROVAL'
          ) {
            showToast(`✅ Deletion request approved and deducted from Collections.`);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ticket_verification_chats'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const myId = String(currentUser?.id || '').toLowerCase().trim();
            const myUsername = String(currentUser?.username || '').toLowerCase().trim();
            const myName = String(currentUser?.full_name || currentUser?.fullName || '').toLowerCase().trim();

            const senderId = String(payload.new?.sender_id || '').toLowerCase().trim();
            const senderUsername = String(payload.new?.sender_username || '').toLowerCase().trim();
            const senderName = String(payload.new?.sender_name || '').toLowerCase().trim();

            const isMe = (myId && (senderId === myId || senderUsername === myId)) ||
              (myUsername && (senderId === myUsername || senderUsername === myUsername || senderName === myUsername)) ||
              (myName && (senderName === myName || senderId === myName));

            // Only alert participants of the room this message was posted in.
            // Messages outside this user's rooms cannot change their pending count,
            // so bail out WITHOUT re-querying (previously a full COUNT per message).
            if (!isUserInChatRoom(payload.new, currentUser)) {
              return;
            }

            if (!isMe) {
              const sender = payload.new?.sender_name || 'SSR Agent';
              const msgSnippet = payload.new?.image_url
                ? '📷 Sent a ticket photo'
                : (payload.new?.message_text || payload.new?.message || payload.new?.text || 'Sent a new message');
              const roomId = payload.new?.room_id || null;
              const subOffice = payload.new?.sub_office || '';
              const senderId = payload.new?.sender_id || null;

              // Check if window is already open in active docked multi-chats
              const isOpenInDock = openChats.some(c =>
                (c.id && (c.id === roomId || String(c.id).toLowerCase() === String(senderId).toLowerCase())) ||
                (c.username && String(c.username).toLowerCase() === String(senderUsername).toLowerCase())
              );

              // In-app heads-up floating banner popup if not currently focused
              if (!isOpenInDock) {
                triggerNotificationPopup({
                  id: `chat_${payload.new?.id || Date.now()}`,
                  type: 'chat',
                  title: sender,
                  message: msgSnippet,
                  senderName: sender,
                  senderId,
                  roomId,
                  subOffice
                });
                setPendingTicketsChatCount(prev => prev + 1);
              }

              // Dispatch Web Push / Browser notification + audio chime
              notificationService.sendChatNotification({
                senderName: sender,
                senderId,
                roomId,
                subOffice,
                message: msgSnippet,
                currentUserId: currentUser?.id || currentUser?.username,
                onClick: () => {
                  if (roomId) {
                    handleOpenTicketChat({
                      id: roomId,
                      name: sender,
                      sub_office: subOffice,
                      isGroup: String(roomId).startsWith('group-')
                    });
                  } else {
                    handleOpenTicketChat({
                      id: senderId || sender,
                      username: sender,
                      full_name: sender,
                      sub_office: subOffice
                    });
                  }
                }
              });
            }
          } else {
            // UPDATE / DELETE (reactions, verifications, deletions) are user-driven
            // and infrequent, but batch rapid-fire bursts into one count query.
            if (chatEventDebounceRef.current) clearTimeout(chatEventDebounceRef.current);
            chatEventDebounceRef.current = setTimeout(() => fetchPendingChatCount(), 500);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'system_settings'
        },
        (payload) => {
          const row = payload.new || payload.old;
          if (!row) {
            loadSystemSettings();
            return;
          }
          if (row.key === 'user_feature_permissions' || row.key === 'user_features_config') {
            let parsed = row.value;
            while (typeof parsed === 'string') {
              try {
                const next = JSON.parse(parsed);
                if (next === parsed) break;
                parsed = next;
              } catch { break; }
            }
            if (parsed && typeof parsed === 'object') {
              setUserFeaturesConfig({
                default_copy_transaction: parsed.default_copy_transaction === true,
                default_qr_modal: parsed.default_qr_modal === true,
                users: parsed.users || {}
              });
            }
          } else {
            loadSystemSettings();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'audit_logs'
        },
        (payload) => {
          if (!payload.new) return;
          const currentUserName = (currentUser?.full_name || currentUser?.username || '').trim().toLowerCase();
          const actorName = payload.new.actor_username || 'System';
          const isMe = String(actorName).trim().toLowerCase() === currentUserName;

          const action = payload.new.action || 'ACTIVITY';
          const targetType = payload.new.target_type || '';
          const targetId = payload.new.target_id || '';
          const subOffice = payload.new.sub_office || '';
          const actorRole = payload.new.actor_role || '';

          // Omit video call logs from push notifications & popup alerts
          if (
            action.includes('VIDEO_CALL') ||
            targetType === 'VIDEO_CALL' ||
            action === 'VIDEO_CALL_COMPLETED' ||
            action.includes('CALL_LOG')
          ) {
            return;
          }

          // Realtime Toast alert when permissions are updated for SSR
          if (action === 'USER_FEATURE_PERMISSIONS_UPDATED' && !isMe) {
            const role = String(currentUser?.role || '').toLowerCase();
            if (role.includes('sales') || role.includes('ssr')) {
              showToast('🔔 Feature permissions (Copy/QR) updated by Administrator.');
            }
          }

          // SSR and Unclaimed Specialist can ONLY view pop notifications & feed for:
          // Ticket Execution, Returned Winnings, Incident Reports (IR), and Settlement Agreements
          const isOperationalUser = isSSRRole(currentUser?.role) || isUnclaimedSpecialistRole(currentUser?.role);
          if (isOperationalUser && !isOperationalNotification(action, targetType)) {
            return;
          }
          let detailsStr = '';
          if (payload.new.details) {
            try {
              detailsStr = typeof payload.new.details === 'object' ? JSON.stringify(payload.new.details) : String(payload.new.details);
            } catch {
              detailsStr = String(payload.new.details);
            }
          }

          const notifId = payload.new.id ? `audit-${payload.new.id}` : `audit-${Date.now()}`;

          const auditNotif = {
            id: notifId,
            type: 'audit',
            title: `Audit: ${action.replace(/_/g, ' ')}`,
            action,
            actorUsername: actorName,
            actorRole,
            targetType,
            targetId,
            subOffice,
            message: `${actorName}${actorRole ? ` (${actorRole})` : ''} performed ${action.replace(/_/g, ' ')}${targetId ? ` on #${targetId}` : ''}`,
            details: detailsStr,
            timestamp: payload.new.created_at || new Date().toISOString(),
            read: false
          };

          // 1. Append to notification center feed
          appendNotification(auditNotif);

          // 2. Dispatch Web Push / Browser notification + popup + audio chime (only for Admins, if not initiated by self)
          const isAdmin = isAdminRole(currentUser?.role) || isSuperAdminRole(currentUser?.role);
          if (!isMe && isAdmin) {
            triggerNotificationPopup(auditNotif);
            notificationService.sendAuditNotification({
              actorUsername: actorName,
              actorRole,
              action,
              targetType,
              targetId,
              subOffice,
              currentUserId: currentUser?.id || currentUser?.username,
              onClick: () => {
                setActiveTab('audit_logs');
              }
            });
          }
        }
      )
      .subscribe();

    return () => {
      if (realtimeDebounceTimerRef.current) {
        clearTimeout(realtimeDebounceTimerRef.current);
      }
      if (chatEventDebounceRef.current) {
        clearTimeout(chatEventDebounceRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [currentUser, fetchReturnedFromSupabase, fetchPendingChatCount, loadSystemSettings]);

  const returnedTransIds = useMemo(() => new Set(returnedData.map(i => getTicketTransId(i).toLowerCase()).filter(Boolean)), [returnedData]);

  const pendingFilteredData = useMemo(() => {
    const isRestrictedBranchUser = !isAdminRole(currentUser?.role) && currentUser?.sub_office && currentUser.sub_office !== 'All';
    const userSub = isRestrictedBranchUser ? String(currentUser.sub_office).toLowerCase().trim() : null;

    return data.filter(i => {
      if (i.isClaim == 1 || i.isClaim === '1' || i.isClaim === true || i.isClaim === 'true') return false;

      // Non-admin branch scoping safeguard: strictly reject tickets outside assigned branch
      if (userSub) {
        const itemSub = String(i.sub_office || '').toLowerCase().trim();
        const matchesSubOffice = (
          itemSub === 'all' ||
          !itemSub ||
          itemSub.includes(userSub) ||
          userSub.includes(itemSub) ||
          (userSub.includes('mandaue') && itemSub.includes('mandaue'))
        );
        if (!matchesSubOffice) {
          return false;
        }
      }

      // Exclude usernames or supervisors with '-SK' (e.g. SPVR-PERYA-SK)
      const uName = String(i.username || '').trim().toUpperCase();
      const sName = String(i.supervisor || '').trim().toUpperCase();
      if (uName.includes('-SK') || sName.includes('-SK')) return false;

      // Restrict all not related supervisors:
      // Item must belong to an authorized supervisor for its specific sub-office,
      // and must be recognized in at least one authorized supervisor whitelist across the system.
      if (!isAnyAllowedSupervisor(i)) return false;
      if (!isAllowedSupervisorForOffice(i, i.sub_office)) return false;

      const isReturned = returnedTransIds.has(String(i.transactionId || i.transId || i.receipt_no || i.ticket_no || '').trim().toLowerCase()) ||
                         returnedTransIds.has(getTicketTransId(i).toLowerCase());
      if (isReturned) return false;
      const itemDateVal = i.drawDate || i.drawTime || i.created_at || i.date;
      const itemDateStr = parseToDateString(itemDateVal);
      if (!itemDateStr) return true;
      if (fromDate && itemDateStr < fromDate) return false;
      if (toDate && itemDateStr > toDate) return false;
      return true;
    });
  }, [data, returnedTransIds, fromDate, toDate, currentUser]);

  const filteredData = useMemo(() => {
    if (!searchQuery.trim()) return pendingFilteredData;
    const q = searchQuery.toLowerCase().trim();
    return pendingFilteredData.filter((item, i) =>
      (item.username || '').toLowerCase().includes(q) ||
      (item.fullName || item.outlet || '').toLowerCase().includes(q) ||
      (item.transactionId || item.transaction_id || item.transId || item.receipt_no || item.ticket_no || `REC-${i + 1}`).toLowerCase().includes(q) ||
      (item.location || '').toLowerCase().includes(q) ||
      (item.betNo || item.CombiNo || '').toLowerCase().includes(q) ||
      (item.betCode || '').toLowerCase().includes(q) ||
      (item.sub_office || '').toLowerCase().includes(q)
    );
  }, [pendingFilteredData, searchQuery]);

  const groupedData = useMemo(() => {
    if (!Array.isArray(filteredData) || !filteredData.length) return {};
    return filteredData.reduce((acc, item) => {
      if (!isAnyAllowedSupervisor(item)) return acc;
      const userKey = (item.username || item.supervisor || 'UNASSIGNED-USER').trim().toUpperCase();
      if (userKey === 'UNASSIGNED-USER') return acc;
      (acc[userKey] = acc[userKey] || []).push(item);
      return acc;
    }, {});
  }, [filteredData]);

  const totals = useMemo(() => {
    if (!Array.isArray(filteredData) || !filteredData.length) return { betAmount: 0, winAmount: 0, count: 0 };
    return filteredData.reduce((acc, item) => ({
      betAmount: acc.betAmount + parseFloat(item.betAmount ?? item.amount ?? item.gross ?? 0),
      winAmount: acc.winAmount + parseFloat(item.winAmount ?? 0),
      count: acc.count + 1
    }), { betAmount: 0, winAmount: 0, count: 0 });
  }, [filteredData]);

  const activeDisplayDate = useMemo(() => {
    if (!fromDate && !toDate) return 'All Active Unclaimed Records';
    const formatToMDY = (dStr) => {
      if (!dStr) return '';
      const parts = dStr.split('-');
      if (parts.length === 3) {
        const [year, month, day] = parts;
        return `${month}/${day}/${year}`;
      }
      return dStr;
    };
    if (fromDate === toDate) {
      return formatToMDY(fromDate);
    }
    return `${formatToMDY(fromDate)} to ${formatToMDY(toDate)}`;
  }, [fromDate, toDate]);

  const handleRowClick = (item, index) => {
    const computedTransId = getTicketTransId(item, `REC-${index + 1}`);
    const siblingBets = (data || []).filter(d => {
      const dTransId = getTicketTransId(d);
      return dTransId && dTransId.toLowerCase() === computedTransId.toLowerCase();
    });
    setSelectedTicket({
      ...item,
      computedTransId,
      siblingBets: siblingBets.length > 0 ? siblingBets : [item]
    });
    setIsModalOpen(true);
  };

  const handleConfirmReturn = async (payloadObj) => {
    if (!selectedTicket) return;
    setIsSaving(true);

    // Support legacy string or new object format
    const tellerStatus = typeof payloadObj === 'object' ? payloadObj.tellerStatus : (payloadObj || 'ACTIVE');
    const hrValidEmail = typeof payloadObj === 'object' ? payloadObj.hrValidEmail : null;
    const isInactiveStatus = tellerStatus === 'PULL-OUT' || tellerStatus === 'AWOL' || tellerStatus === 'TERMINATED' || tellerStatus === 'APPROVE TELLER STATUS';
    const isApprovalRequired = isInactiveStatus || tellerStatus === 'APPROVE TELLER STATUS' || tellerStatus === 'FOR_APPROVAL';

    const winAmt = parseFloat(selectedTicket.winAmount ?? 0);
    const admP = commissionConfig?.adminPercent ?? 50;
    const agtP = commissionConfig?.agentPercent ?? 30;
    const stfP = commissionConfig?.staffPercent ?? 10;
    const colP = commissionConfig?.collectorPercent ?? 10;

    const targetSubOffice = currentUser?.sub_office && currentUser.sub_office !== 'All'
      ? currentUser.sub_office
      : (selectedTicket.location || selectedTicket.address || 'Mandaue Central');

    const targetTransId = String(selectedTicket.computedTransId || selectedTicket.transactionId || '').trim();
    // Detect all bets on the same physical ticket (matching transactionId)
    const siblingBets = (data || []).filter(item => {
      const itemTid = getTicketTransId(item);
      return itemTid && itemTid.toLowerCase() === targetTransId.toLowerCase();
    });

    const targets = siblingBets.length > 0
      ? siblingBets
      : (selectedTicket.siblingBets && selectedTicket.siblingBets.length > 0
          ? selectedTicket.siblingBets
          : [selectedTicket]);

    // Raw payloads (with uniform targetTransId)
    const rawPayloads = targets.map((ticket, idx) => {
      const itemWinAmt = parseFloat(ticket.winAmount ?? 0);
      const itemAdminComm = itemWinAmt * (admP / 100);
      const itemAgentComm = itemWinAmt * (agtP / 100);
      const itemStaffComm = itemWinAmt * (stfP / 100);
      const itemColComm = itemWinAmt * (colP / 100);

      return {
        apiId: ticket.id || ticket.sourceId || null,
        transactionId: targetTransId,
        username: ticket.username || null,
        fullName: ticket.fullName || ticket.outlet || null,
        address: ticket.address || null,
        location: ticket.location || null,
        outlet: ticket.outlet || null,
        supervisor: ticket.supervisor || null,
        sub_office: targetSubOffice,
        drawTime: ticket.drawTime || ticket.draw || null,
        drawDate: ticket.drawDate || ticket.created_at || null,
        betNo: ticket.betNo || ticket.CombiNo || ticket.SoldOutCombiNo || null,
        betCode: ticket.betCode || (ticket.rambolito ? 'RS3' : 'TS3'),
        rambolito: ticket.rambolito !== undefined ? ticket.rambolito : (ticket.betCode === 'RS3' ? 1 : 0),
        betAmount: parseFloat(ticket.betAmount ?? ticket.amount ?? ticket.gross ?? 0),
        winAmount: itemWinAmt,
        return_amount_out: itemWinAmt,
        admin_commission: itemAdminComm,
        agent_commission: itemAgentComm,
        staff_commission: itemStaffComm,
        collector_commission: itemColComm,
        receipt_status: 'NO_RECEIPT',
        teller_status: tellerStatus !== 'ACTIVE' ? tellerStatus : null,
        hr_valid_email: isInactiveStatus ? hrValidEmail : null,
        unclaimed_approval_status: isApprovalRequired ? 'PENDING' : null,
        unclaimed_approved_by: null,
        status: ticket.status ?? (gatewayConfig?.isClaim === 1 ? 1 : 0)
      };
    });

    // Resilient fallback payloads: if database still has single-column unique constraint on transactionId,
    // secondary sibling combinations receive a deterministic suffix that getTicketTransId automatically strips
    const resilientPayloads = targets.map((ticket, idx) => {
      const p = { ...rawPayloads[idx] };
      if (targets.length > 1 && idx > 0) {
        const code = ticket.betCode || (ticket.rambolito ? 'RS3' : 'TS3');
        p.transactionId = `${targetTransId}__${code}_${idx + 1}`;
      }
      return p;
    });

    const payloads = resilientPayloads;

    try {
      // 1. First attempt upsert using composite constraint (transactionId,betCode)
      let { error } = await supabase.from('returned_winnings').upsert(rawPayloads, { onConflict: 'transactionId,betCode' });

      // 2. If composite constraint is not yet added in database (code 42P10) or duplicate key constraint (23505)
      if (error && (error.code === '42P10' || error.code === '23505' || String(error.message || '').includes('ON CONFLICT') || String(error.message || '').includes('returned_winnings_transactionId_key'))) {
        if (resilientPayloads.length === 1) {
          const fallbackRes = await supabase.from('returned_winnings').upsert(resilientPayloads, { onConflict: 'transactionId' });
          error = fallbackRes.error;
        } else {
          for (const p of resilientPayloads) {
            const fallbackRes = await supabase.from('returned_winnings').upsert([p], { onConflict: 'transactionId' });
            if (fallbackRes.error) {
              error = fallbackRes.error;
              break;
            }
          }
          if (error && !error.message?.includes('duplicate key')) error = null;
        }
      }
      if (error) throw error;

      const totalWin = payloads.reduce((sum, p) => sum + p.winAmount, 0);
      const totalAdminComm = payloads.reduce((sum, p) => sum + p.admin_commission, 0);

      await supabase.from('audit_logs').insert([{
        actor_username: currentUser?.username || 'SYSTEM',
        actor_role: currentUser?.role || 'Sales Service Representative',
        action: 'TICKET_RETURNED',
        target_type: 'returned_winnings',
        target_id: targetTransId,
        sub_office: targetSubOffice,
        details: {
          winAmount: totalWin,
          admin_commission: totalAdminComm,
          betsCount: payloads.length,
          betCodes: payloads.map(p => p.betCode)
        }
      }]);

      if (isInactiveStatus && hrValidEmail) {
        try {
          const approvalLink = `${window.location.origin}${window.location.pathname}?hr_approval_transId=${encodeURIComponent(String(selectedTicket.computedTransId).trim())}&hr_email=${encodeURIComponent(hrValidEmail.trim())}`;
          const { serviceId, hrInactiveTemplateId, publicKey } = EMAILJS_CONFIG;
          if (serviceId && hrInactiveTemplateId && publicKey) {
            const emailRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                service_id: serviceId,
                template_id: hrInactiveTemplateId,
                user_id: publicKey,
                template_params: {
                  to_email: hrValidEmail,
                  hr_email: hrValidEmail,
                  teller_status: tellerStatus,
                  teller_name: selectedTicket.fullName || selectedTicket.outlet || 'Unknown Teller',
                  transaction_id: String(selectedTicket.computedTransId).trim(),
                  submitted_by: currentUser?.full_name || currentUser?.username || 'SSR UI',
                  sub_office: targetSubOffice,
                  win_amount: `₱${winAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                  approval_link: approvalLink,
                  link: approvalLink,
                  action_url: approvalLink,
                },
              }),
            });

            if (!emailRes.ok) {
              const errTxt = await emailRes.text();
              console.error("EmailJS Error Response:", errTxt);
              alert("Warning: Ticket saved, but EmailJS failed to send the HR notification. Error: " + errTxt);
            } else {
              console.log("EmailJS successfully sent HR notification with direct approval link.");
            }
          } else {
            console.warn("EmailJS configuration is missing, aborting send.");
          }
        } catch (emailErr) {
          console.warn('Failed to send HR notification email:', emailErr);
          alert("Network or internal error when attempting to send HR email: " + emailErr.message);
        }
      }

      showToast(`Ticket ${selectedTicket.computedTransId} returned to Supabase ledger successfully!`);
      setIsModalOpen(false);
      setSelectedTicket(null);
      await fetchReturnedFromSupabase();
      await fetchData();
    } catch (err) {
      alert(`Failed to save return record: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecord = async (item) => {
    try {
      const transId = getTicketTransId(item);
      const query = item.id
        ? supabase.from('returned_winnings').delete().eq('id', item.id)
        : supabase.from('returned_winnings').delete().eq('transactionId', transId);
      const { error } = await query;
      if (error) throw error;

      try {
        await supabase.from('audit_logs').insert([{
          actor_username: currentUser?.username || 'SYSTEM',
          actor_role: currentUser?.role || 'Unclaimed Specialist',
          action: 'RECORD_DELETED',
          target_type: 'returned_winnings',
          target_id: transId,
          sub_office: item.sub_office || 'Mandaue Central',
          details: {
            teller_outlet: item.fullName || item.outlet || item.username || 'N/A',
            transId,
            draw: item.drawTime || item.drawDate || item.draw || item.created_at || 'N/A',
            betNo: item.betNo || item.bet_no || 'N/A',
            betCode: item.betCode || item.bet_code || 'RS3',
            betAmount: parseFloat(item.betAmount ?? item.bet_amount ?? 0),
            winAmount: parseFloat(item.winAmount ?? item.win_amount ?? 0),
            dateReturned: item.date_returned || item.dateReturned || item.created_at || 'N/A',
            reason: 'Claimed and deleted from returned winnings ledger'
          }
        }]);
      } catch (auditErr) {
        console.warn('Audit write note:', auditErr);
      }

      showToast(`Record ${transId} successfully deleted from Supabase ledger.`);
      await fetchReturnedFromSupabase();
    } catch (err) {
      alert(`Delete Error: ${err.message}`);
    }
  };

  const handleSaveAgreement = async (payload) => {
    try {
      // Write all settlement data directly onto the returned_winnings row(s).
      // No separate settlement_agreements table is used.
      const updateFields = {
        isUnderSettlement: true,
        settlementTerms: {
          agreementDate: payload.agreementDate,
          reason: payload.reason,
          frequency: payload.frequency,
          sub_office: payload.ticket?.sub_office || payload.sub_office || 'Mandaue Central',
          bundledTickets: Array.isArray(payload.bundledTickets) ? payload.bundledTickets : undefined,
          totalWinAmount: payload.totalWinAmount ?? payload.ticket?.winAmount ?? undefined,
          installmentsCount: payload.installmentsCount,
          installments: payload.installments,
          signatories: payload.signatories || null
        },
        // Keep the row column in sync so sub-office scoping (reminder cron,
        // saved-agreements list) resolves correctly without parsing JSONB.
        sub_office: payload.ticket?.sub_office || payload.sub_office || 'Mandaue Central',
        totalInstallmentAmount: payload.totalInstallmentAmount,
        settlementStatus: 'PENDING',
        updated_at: new Date().toISOString()
      };

      let saveQuery = supabase.from('returned_winnings').update(updateFields);
      const rowIds = Array.isArray(payload.ticketRowIds) ? payload.ticketRowIds.filter(Boolean) : [];
      if (rowIds.length > 0) {
        saveQuery = saveQuery.in('id', rowIds);
      } else {
        saveQuery = saveQuery.eq('transactionId', payload.transactionId);
      }

      const { error } = await saveQuery;

      if (error) throw error;

      await supabase.from('audit_logs').insert([{
        actor_username: currentUser?.username || 'SYSTEM',
        actor_role: currentUser?.role || 'Unclaimed Specialist',
        action: 'SETTLEMENT_AGREEMENT_SAVED',
        target_type: 'returned_winnings',
        target_id: payload.transactionId,
        sub_office: payload.ticket?.sub_office || 'Mandaue Central',
        details: { installmentsCount: payload.installmentsCount, total: payload.totalInstallmentAmount }
      }]);

      showToast(`Settlement Agreement for ${payload.transactionId} saved to database successfully!`);
      await fetchReturnedFromSupabase();
    } catch (err) {
      alert(`Failed to save agreement: ${err.message}`);
    }
  };


  // User-level feature capabilities (Copy Transaction & QR Modal) - per SSR account
  const userFeaturePermissions = useMemo(() => {
    // Non-SSR roles (Superadmin, Admin, Unclaimed Specialist) retain full access
    if (!isSSRRole(currentUser?.role)) {
      return {
        canCopyTransaction: true,
        canOpenQrModal: true,
        hideTransIdColumn: false
      };
    }
    // Sales Service Representative (SSR) accounts:
    const myKey = String(currentUser?.username || '').toLowerCase().trim();
    const userOverride = userFeaturesConfig?.users?.[myKey];
    return {
      canCopyTransaction: userOverride?.enableCopyTransaction ?? userFeaturesConfig?.default_copy_transaction ?? false,
      canOpenQrModal: userOverride?.enableQrModal ?? userFeaturesConfig?.default_qr_modal ?? false,
      hideTransIdColumn: userOverride?.enableHideTransId ?? userFeaturesConfig?.default_hide_trans_id ?? false
    };
  }, [currentUser, userFeaturesConfig]);

  const handleCopySupervisorImage = async (userKey) => {
    const captureNode = document.getElementById(`supervisor-card-${userKey}`);
    if (!captureNode) {
      alert("Could not find table element to capture screenshot.");
      return;
    }

    setIsCapturingImage(userKey);
    try {
      // Find all elements that should be excluded and temporarily hide them to collapse container height
      const excludeEls = captureNode.querySelectorAll('[data-screenshot-exclude="true"], .hide-in-screenshot');
      const savedDisplays = [];
      excludeEls.forEach((el) => {
        savedDisplays.push({ el, display: el.style.display });
        el.style.display = 'none';
      });

      // Find all overflow containers inside the capture node
      const overflowEls = captureNode.querySelectorAll('.overflow-x-auto, .overflow-y-auto, [class*="overflow"]');
      const savedStyles = [];
      overflowEls.forEach((el) => {
        savedStyles.push({ el, overflow: el.style.overflow, overflowX: el.style.overflowX });
        el.style.overflow = 'visible';
        el.style.overflowX = 'visible';
      });

      const dataUrl = await toPng(captureNode, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        style: {
          overflow: 'visible',
          maxWidth: 'none',
          height: 'auto'
        }
      });

      // Restore excluded elements
      savedDisplays.forEach(({ el, display }) => {
        el.style.display = display;
      });

      // Restore overflow styles
      savedStyles.forEach(({ el, overflow, overflowX }) => {
        el.style.overflow = overflow;
        el.style.overflowX = overflowX;
      });

      const response = await fetch(dataUrl);
      const blob = await response.blob();

      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({ [blob.type]: blob });
        await navigator.clipboard.write([item]);
        setCopiedSupervisorKey(userKey);
        showToast(`Table for "${userKey}" copied as image to clipboard!`);
        setTimeout(() => setCopiedSupervisorKey(null), 3000);
      } else {
        const downloadLink = document.createElement('a');
        downloadLink.href = dataUrl;
        downloadLink.download = `supervisor_${userKey}_${todayStr}.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        showToast(`Image downloaded for "${userKey}" successfully!`);
      }
    } catch (err) {
      console.error("Failed to copy image:", err);
      alert("Error capturing screenshot: " + (err.message || err));
    } finally {
      setIsCapturingImage(null);
    }
  };

  const handleLoginSuccess = (user) => {
    try {
      localStorage.setItem('stl_user_session', JSON.stringify(user));
    } catch (e) {
      console.warn('Could not persist session:', e);
    }
    setCurrentUser(user);
    // If there's a pw_token in the URL, redirect to profile page for password confirmation
    const params = new URLSearchParams(window.location.search);
    const pwToken = params.get('pw_token');
    if (pwToken) {
      setIsProfileModalOpen(true);
    }
    const targetTab = isSuperAdminRole(user?.role) ? 'superadmin' : 'unclaimed';
    setActiveTab(targetTab);
    try {
      localStorage.setItem('stl_active_tab', targetTab);
    } catch { }
  };

  const handleUserUpdated = (updatedUser) => {
    const merged = { ...currentUser, ...updatedUser };
    setCurrentUser(merged);
    try {
      localStorage.setItem('stl_user_session', JSON.stringify(merged));
    } catch (e) {
      console.warn('Could not persist updated session:', e);
    }
    showToast('Profile updated successfully!');
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('stl_user_session');
      localStorage.removeItem('stl_active_tab');
    } catch (e) {
      console.warn('Could not clear session storage:', e);
    }
    setCurrentUser(null);
    setActiveTab('unclaimed');
  };

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    enforceLockdownOnNavigation(newTab);
    try {
      localStorage.setItem('stl_active_tab', newTab);
    } catch { }
  };

  // Background session verification (checks if current user account is still active in database)
  useEffect(() => {
    if (!currentUser?.username) return;

    let isMounted = true;
    const verifySession = async () => {
      try {
        const { data, error } = await supabase
          .from('app_users')
          .select('id, username, full_name, role, sub_office, is_active')
          .eq('username', currentUser.username.trim().toLowerCase())
          .maybeSingle();

        if (isMounted) {
          if (error || !data || data.is_active === false) {
            handleLogout();
          } else {
            const updated = { ...currentUser, ...data };
            localStorage.setItem('stl_user_session', JSON.stringify(updated));
            setCurrentUser(updated);
          }
        }
      } catch {
        // Safe offline fallback
      }
    };

    verifySession();
    return () => { isMounted = false; };
  }, [currentUser?.username]);

  const handleCopyTransId = (transId) => {
    if (!userFeaturePermissions.canCopyTransaction) {
      setToastMessage('⚠️ Copy Transaction is disabled for your user account by Administrator.');
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }
    if (!transId) return;
    const strId = String(transId).trim();
    if (strId && strId !== 'N/A') {
      setCopiedTransIds(prev => new Set(prev).add(strId));
    }
  };

  const handleOpenQrModal = (ticket) => {
    if (!userFeaturePermissions.canOpenQrModal) {
      setToastMessage('⚠️ QR Modal access is disabled for your user account by Administrator.');
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }
    if (!ticket) return;
    const computedId = getTicketTransId(ticket, 'N/A');
    if (computedId && computedId !== 'N/A') {
      setOpenedQrTransIds(prev => new Set(prev).add(computedId));
    }
    setQrModalTicket({ ...ticket, computedTransId: computedId });
    setIsQrModalOpen(true);
  };

  const activeReturnedCount = useMemo(() => {
    return (returnedData || []).filter(item => !isInactiveTellerRecord(item)).length;
  }, [returnedData]);

  // If not logged in, render Login page (along with ProfileSettingsModal and HrApprovalModal)
  if (!currentUser) {
    return (
      <>
        <Login onLoginSuccess={handleLoginSuccess} />
        <ProfileSettingsModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={currentUser}
          onUserUpdated={handleUserUpdated}
        />
        <HrApprovalModal
          isOpen={Boolean(hrApprovalTicketId)}
          transId={hrApprovalTicketId}
          hrEmail={hrApprovalEmail}
          onClose={() => {
            setHrApprovalTicketId(null);
            setHrApprovalEmail(null);
          }}
          onApproved={async (transId, status) => {
            showToast(`Teller status for ${transId} has been ${status.toLowerCase()} by HR!`);
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('hr_approval_transId');
              url.searchParams.delete('hr_transId');
              url.searchParams.delete('hr_token');
              url.searchParams.delete('hr_email');
              window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
            } catch { }
          }}
        />
      </>
    );
  }

  return (
    <>
      <MainLayout
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        setActiveTab={handleTabChange}
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        onLogout={handleLogout}
        onSync={() => fetchData(true)}
        isSyncing={loading}
        toastMessage={toastMessage}
        pendingCount={pendingFilteredData.length}
        returnedCount={activeReturnedCount}
        pendingTicketsChatCount={pendingTicketsChatCount}
        onOpenTicketChat={handleOpenTicketChat}
        onOpenBot={() => setIsBotOpen(true)}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onClearNotifications={handleClearNotifications}
        activeNotificationPopup={activeNotificationPopup}
        onDismissNotificationPopup={() => setActiveNotificationPopup(null)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onlineUserIds={onlineUserIds}
      >
        <AppRoutes
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          currentUser={currentUser}
          isSuperAdmin={isSuperAdmin}
          canCopyTransaction={userFeaturePermissions.canCopyTransaction}
          canOpenQrModal={userFeaturePermissions.canOpenQrModal}
          // Unclaimed Registry Props
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          gatewayEndpoints={gatewayEndpoints}
          selectedEndpointFilter={selectedEndpointFilter}
          setSelectedEndpointFilter={setSelectedEndpointFilter}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          totals={totals}
          errorMsg={errorMsg}
          showDailyTable={showDailyTable}
          setShowDailyTable={setShowDailyTable}
          loading={loading}
          groupedData={groupedData}
          activeDisplayDate={activeDisplayDate}
          onRowClick={handleRowClick}
          onCopySupervisorImage={handleCopySupervisorImage}
          isCapturingImage={isCapturingImage}
          copiedSupervisorKey={copiedSupervisorKey}
          copiedSupervisorKeys={copiedSupervisorKeys}
          copiedTransIds={copiedTransIds}
          formatDrawTime={formatDrawTime}
          onOpenQrModal={userFeaturePermissions.canOpenQrModal ? handleOpenQrModal : null}
          hideTransIdColumn={userFeaturePermissions.hideTransIdColumn}
          // Returned Winnings Props
          returnedGroupedData={null}
          returnedFilteredData={returnedData}
          liveData={data}
          isLoadingLive={loading}
          onDeleteRecord={handleDeleteRecord}
          onDataUpdated={fetchReturnedFromSupabase}
          onNavigateToSettlement={handleNavigateToSettlement}
          // Settlement Props
          selectedSettlementTicketId={selectedSettlementTicketId}
          onSaveAgreement={handleSaveAgreement}
          onSyncLedger={fetchReturnedFromSupabase}
          onSyncClaimedTickets={() => fetchData(true)}
          liveClaimedTransactionIds={liveClaimedTransactionIds}
          onUserUpdated={handleUserUpdated}
          onConfigUpdated={loadSystemSettings}
        />
      </MainLayout>

      {/* Floating Docked Multi-Chat Messenger Windows (Side-by-Side) */}
      <div className="fixed bottom-0 right-3 sm:right-6 z-[9999] flex flex-row-reverse items-end gap-3 pointer-events-none max-w-[calc(100vw-24px)] overflow-x-auto pb-0">
        {openChats.map((contact) => {
          const contactKey = contact.id || contact.username || 'chat';
          return (
            <TicketVerificationChatModal
              key={contactKey}
              isOpen={true}
              onClose={() => {
                setOpenChats((prev) => prev.filter((c) => (c.id || c.username) !== contactKey));
              }}
              currentUser={currentUser}
              selectedContact={contact}
              unclaimedData={data}
              returnedData={returnedData}
              onTicketVerified={handleTicketVerifiedFromChat}
              onlineUserIds={onlineUserIds}
            />
          );
        })}
      </div>

      {/* Automated AI Ticket Verification Bot Modal */}
      <TicketVerificationBotModal
        isOpen={isBotOpen}
        onClose={() => setIsBotOpen(false)}
        currentUser={currentUser}
        unclaimedData={data}
        returnedData={returnedData}
        gatewayEndpoints={gatewayEndpoints}
        onNavigateToSettlement={handleNavigateToSettlement}
      />

      {/* Floating Draggable Agent Maria Verifier Bot Launcher */}
      {!isBotOpen && openChats.length === 0 && currentUser && (
        <DraggableBotLauncher onClick={() => setIsBotOpen(true)} />
      )}

      {/* Standalone Reusable Confirmation Modal */}
      <ConfirmReturnModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTicket(null);
        }}
        ticket={selectedTicket}
        siblingBets={selectedTicket?.siblingBets || []}
        commissionConfig={commissionConfig}
        isSaving={isSaving}
        copiedTransIds={copiedTransIds}
        openedQrTransIds={openedQrTransIds}
        onCopyTransId={handleCopyTransId}
        onConfirm={(payload) => handleConfirmReturn(payload)}
        onOpenQrModal={handleOpenQrModal}
        currentUser={currentUser}
        canCopyTransaction={userFeaturePermissions.canCopyTransaction}
        canOpenQrModal={userFeaturePermissions.canOpenQrModal}
      />

      {/* Standalone Reusable QR Modal */}
      <TicketQrModal
        isOpen={isQrModalOpen}
        onClose={() => {
          setIsQrModalOpen(false);
          setQrModalTicket(null);
        }}
        ticket={qrModalTicket}
        copiedTransIds={copiedTransIds}
        onCopyTransId={handleCopyTransId}
      />

      {/* Standalone Reusable Profile & Account Security Modal */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentUser={currentUser}
        onUserUpdated={handleUserUpdated}
      />

      {/* Standalone Dedicated HR Inactive Teller Status Approval Modal */}
      <HrApprovalModal
        isOpen={Boolean(hrApprovalTicketId)}
        transId={hrApprovalTicketId}
        hrEmail={hrApprovalEmail}
        onClose={() => {
          setHrApprovalTicketId(null);
          setHrApprovalEmail(null);
        }}
        onApproved={async (transId, status) => {
          showToast(`Teller status for ${transId} has been ${status.toLowerCase()} by HR!`);
          await fetchReturnedFromSupabase();
          await fetchData();
        }}
      />
    </>
  );
}

// Draggable Floating Verifier Bot Launcher Component
function DraggableBotLauncher({ onClick }) {
  const [pos, setPos] = useState({ x: null, y: null });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);
  const dragDataRef = useRef({ startX: 0, startY: 0, initX: 0, initY: 0, moved: false });

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const clientX = e.clientX ?? e.touches?.[0]?.clientX;
    const clientY = e.clientY ?? e.touches?.[0]?.clientY;
    if (clientX === undefined || clientY === undefined) return;

    const el = dragRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    dragDataRef.current = {
      startX: clientX,
      startY: clientY,
      initX: rect.left,
      initY: rect.top,
      moved: false
    };

    const handlePointerMove = (moveEvent) => {
      const curX = moveEvent.clientX ?? moveEvent.touches?.[0]?.clientX;
      const curY = moveEvent.clientY ?? moveEvent.touches?.[0]?.clientY;
      if (curX === undefined || curY === undefined) return;

      const deltaX = curX - dragDataRef.current.startX;
      const deltaY = curY - dragDataRef.current.startY;

      if (Math.hypot(deltaX, deltaY) > 5) {
        dragDataRef.current.moved = true;
        setIsDragging(true);
      }

      if (dragDataRef.current.moved) {
        const maxX = window.innerWidth - rect.width - 10;
        const maxY = window.innerHeight - rect.height - 10;
        const newX = Math.max(10, Math.min(maxX, dragDataRef.current.initX + deltaX));
        const newY = Math.max(10, Math.min(maxY, dragDataRef.current.initY + deltaY));
        setPos({ x: newX, y: newY });
      }
    };

    const handlePointerUp = () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
      setTimeout(() => setIsDragging(false), 50);
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('touchend', handlePointerUp);
  };

  const handleClick = (e) => {
    if (dragDataRef.current.moved || isDragging) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    onClick();
  };

  const style = pos.x !== null && pos.y !== null ? {
    left: `${pos.x}px`,
    top: `${pos.y}px`,
    bottom: 'auto',
    right: 'auto',
    position: 'fixed'
  } : {};

  return (
    <div
      ref={dragRef}
      onMouseDown={handlePointerDown}
      onTouchStart={handlePointerDown}
      style={style}
      className={`fixed ${pos.x === null ? 'bottom-6 right-6' : ''} z-40 flex flex-col items-center select-none cursor-grab active:cursor-grabbing hover:scale-105 active:scale-95 transition-transform animate-in fade-in touch-none`}
      title="Drag anywhere or click to open Agent Maria Verifier Bot"
    >
      <button
        type="button"
        onClick={handleClick}
        className="flex flex-col items-center group pointer-events-auto"
      >
        <AgentMascotAvatar size="lg" showStatus={true} />
        <span className="mt-1 bg-[#FFD700] text-[#002B66] text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md shadow-lg tracking-wider border border-[#002B66]/20 shadow-blue-950/20">
          VERIFIER BOT
        </span>
      </button>
    </div>
  );
}
