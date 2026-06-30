import React, { useState, useEffect } from 'react';

const API_HOST = "http://localhost:8000";

// Inline SVG Icon Components
const Icons = {
  Building: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect><line x1="9" y1="22" x2="9" y2="16"></line><line x1="15" y1="22" x2="15" y2="16"></line><line x1="9" y1="16" x2="15" y2="16"></line><path d="M9 6h7"></path><path d="M9 10h7"></path></svg>,
  ShieldAlert: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>,
  FileText: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>,
  BarChart: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>,
  Activity: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>,
  Award: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>,
  CreditCard: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>,
  User: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>,
  Lock: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>,
  Check: () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>,
  Upload: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>,
  Sparkles: () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.32 11.32l-.707.707M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"></path></svg>,
  Robot: () => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>
};

// Agent information metadata
const AGENT_DETAILS = {
  "INTAKE": {
    name: "Intake Agent",
    role: "Scope Analyst",
    description: "I construct the structured scope of work, establish tender criteria, and identify missing technical information from building operator notes.",
    status: "Structuring scope details and scanning requirements..."
  },
  "PREQUAL": {
    name: "Vendor Prequalification Agent",
    role: "Compliance Auditor",
    description: "I evaluate vendor credentials, insurance terms, and business licenses to verify commercial qualification.",
    status: "Auditing contractor safety registers and certificates of insurance..."
  },
  "HUMAN_SHORTLIST_APPROVAL": {
    name: "Intake & Prequal Complete",
    role: "Gatekeeper Mode",
    description: "The initial compliance scan is complete. I am waiting for the human operator to select and approve the final contractor shortlist.",
    status: "Awaiting human selection of the bidder shortlist..."
  },
  "TENDER_PACK": {
    name: "Tender Pack Agent",
    role: "Documentation Compiler",
    description: "I draft the Invitation to Tender (ITT) and standard bid templates for the shortlisted general contractors.",
    status: "Compiling ITT package details and formatting templates..."
  },
  "RECEIVE_BIDS": {
    name: "Tender Issued",
    role: "Gatekeeper Mode",
    description: "Tender packages are out. I am waiting for bidders to upload their price, warranty, and timeline proposals.",
    status: "Awaiting bid document uploads from shortlisted contractors..."
  },
  "BID_EVALUATION": {
    name: "Bid Evaluation Agent",
    role: "Commercial Estimator",
    description: "I extract metrics from submitted proposals, verify inclusions/exclusions, identify omissions, and score bids out of 100.",
    status: "Extracting bid figures and conducting cost/exclusion comparison..."
  },
  "HUMAN_DECISION": {
    name: "Evaluation Complete",
    role: "Gatekeeper Mode",
    description: "Bids have been analyzed and ranked. I am waiting for a Manager to award the project to the selected contractor.",
    status: "Awaiting Manager award decision..."
  },
  "NEGOTIATION": {
    name: "Negotiation Agent",
    role: "Contract Risk Manager",
    description: "I analyze the preferred bid's terms to discover savings, identify vague liability clauses, and suggest negotiation terms.",
    status: "Compiling contract risk report and drafting negotiation points..."
  },
  "HUMAN_CONTRACT_APPROVAL": {
    name: "Negotiation Complete",
    role: "Gatekeeper Mode",
    description: "The risk report has been generated. Awaiting Manager signature to execute the final contract.",
    status: "Awaiting Manager contract sign-off..."
  },
  "CONTRACT_AWARD": {
    name: "System Broker",
    role: "Contract Issuer",
    description: "I register the binding service agreement, generate the billing schedule, and transition the project to construction.",
    status: "Issuing contract reference and milestone schedules..."
  },
  "PAYMENT_VALIDATION": {
    name: "Payment Validation Agent",
    role: "Invoice Auditor",
    description: "I compare uploaded invoices against contract values and milestone schedules to detect overbilling or hidden surcharges.",
    status: "Monitoring project invoices. Ready to audit incoming billings..."
  }
};

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  
  // App state
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [bids, setBids] = useState([]);
  const [contract, setContract] = useState(null);
  const [payments, setPayments] = useState([]);
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState('projects');
  
  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // New Project Form
  const [buildingName, setBuildingName] = useState('');
  const [serviceType, setServiceType] = useState('HVAC');
  const [urgency, setUrgency] = useState('Medium');
  const [budget, setBudget] = useState('');
  const [scope, setScope] = useState('');
  
  // Bid upload form
  const [uploadVendorId, setUploadVendorId] = useState('');
  const [uploadPrice, setUploadPrice] = useState('');
  const [uploadTimeline, setUploadTimeline] = useState('6 weeks');
  const [uploadWarranty, setUploadWarranty] = useState('2 years');
  const [uploadExclusions, setUploadExclusions] = useState('None');
  const [uploadFile, setUploadFile] = useState(null);

  // Invoice upload form
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [invoiceMilestone, setInvoiceMilestone] = useState('');
  const [invoiceText, setInvoiceText] = useState('');
  const [invoiceFile, setInvoiceFile] = useState(null);

  // Error / Loading states
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Headers helper
  const getHeaders = () => {
    return {
      'Authorization': `Bearer ${token}`
    };
  };

  // Restore user session
  useEffect(() => {
    if (token) {
      fetch(`${API_HOST}/api/auth/me`, { headers: getHeaders() })
        .then(res => {
          if (!res.ok) throw new Error("Invalid session");
          return res.json();
        })
        .then(data => setUser(data))
        .catch(err => {
          setToken('');
          localStorage.removeItem('token');
        });
    }
  }, [token]);

  // Load basic data
  useEffect(() => {
    if (user) {
      fetchProjects();
      fetchVendors();
    }
  }, [user]);

  // Load project-specific details when selected
  useEffect(() => {
    if (selectedProjectId) {
      const proj = projects.find(p => p.id === selectedProjectId);
      setActiveProject(proj);
      fetchWorkflowState(selectedProjectId);
      fetchAuditLogs(selectedProjectId);
      fetchBids(selectedProjectId);
      fetchContract(selectedProjectId);
    } else {
      setActiveProject(null);
      setWorkflow(null);
      setAuditLogs([]);
      setBids([]);
      setContract(null);
      setPayments([]);
    }
  }, [selectedProjectId, projects]);

  // Fetch payments if contract changes
  useEffect(() => {
    if (contract) {
      fetchPayments(contract.id);
    } else {
      setPayments([]);
    }
  }, [contract]);

  const fetchProjects = () => {
    fetch(`${API_HOST}/api/projects/`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        setProjects(data);
        if (data.length > 0 && !selectedProjectId) {
          setSelectedProjectId(data[data.length - 1].id);
        }
      });
  };

  const fetchVendors = () => {
    fetch(`${API_HOST}/api/vendors/`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setVendors(data));
  };

  const fetchWorkflowState = (projId) => {
    fetch(`${API_HOST}/api/workflow/project/${projId}`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setWorkflow(data));
  };

  const fetchAuditLogs = (projId) => {
    fetch(`${API_HOST}/api/workflow/project/${projId}/audit-logs`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setAuditLogs(data));
  };

  const fetchBids = (projId) => {
    fetch(`${API_HOST}/api/bids/project/${projId}`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setBids(data));
  };

  const fetchContract = (projId) => {
    fetch(`${API_HOST}/api/contracts/project/${projId}`, { headers: getHeaders() })
      .then(res => {
        if (!res.ok) return null;
        return res.json();
      })
      .then(data => setContract(data));
  };

  const fetchPayments = (contractId) => {
    fetch(`${API_HOST}/api/payments/contract/${contractId}`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => setPayments(data));
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    const formData = new URLSearchParams();
    formData.append('username', loginEmail);
    formData.append('password', loginPassword);

    fetch(`${API_HOST}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData
    })
      .then(res => {
        if (!res.ok) throw new Error("Incorrect email or password");
        return res.json();
      })
      .then(data => {
        localStorage.setItem('token', data.access_token);
        setToken(data.access_token);
        setLoginEmail('');
        setLoginPassword('');
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    setSelectedProjectId(null);
    localStorage.removeItem('token');
  };

  const handleCreateProject = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    fetch(`${API_HOST}/api/projects/`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        building_name: buildingName,
        service_type: serviceType,
        urgency,
        budget: parseFloat(budget),
        scope
      })
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to create project");
        return res.json();
      })
      .then(data => {
        setSuccessMsg(`Project for '${buildingName}' created successfully! Intake Agent initiated scope of work.`);
        setBuildingName('');
        setBudget('');
        setScope('');
        fetchProjects();
        setSelectedProjectId(data.id);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Human shortlist approval gate submission
  const handleSubmitShortlist = (selectedVendorIds) => {
    if (selectedVendorIds.length === 0) {
      alert("Please select at least one vendor.");
      return;
    }
    setErrorMsg('');
    setLoading(true);

    fetch(`${API_HOST}/api/workflow/project/${selectedProjectId}/submit-approval`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ shortlisted_vendor_ids: selectedVendorIds })
    })
      .then(res => res.json())
      .then(data => {
        setSuccessMsg("Shortlist approved! Tender Package generated.");
        fetchProjects();
        fetchWorkflowState(selectedProjectId);
        fetchAuditLogs(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Upload bid document
  const handleUploadBid = (e) => {
    e.preventDefault();
    if (!uploadFile) {
      alert("Please select a bid file.");
      return;
    }
    setErrorMsg('');
    setLoading(true);

    const formData = new FormData();
    formData.append('project_id', selectedProjectId);
    formData.append('vendor_id', uploadVendorId);
    formData.append('price', parseFloat(uploadPrice));
    formData.append('timeline', uploadTimeline);
    formData.append('warranty', uploadWarranty);
    formData.append('exclusions', uploadExclusions);
    formData.append('file', uploadFile);

    fetch(`${API_HOST}/api/bids/upload`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    })
      .then(res => {
        if (!res.ok) return res.json().then(e => { throw new Error(e.detail || "Upload failed") });
        return res.json();
      })
      .then(data => {
        setSuccessMsg(`Bid uploaded successfully for Vendor #${uploadVendorId}.`);
        setUploadPrice('');
        setUploadFile(null);
        fetchBids(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Auto-simulate sample bids for shortlist
  const handleAutofillBids = () => {
    if (!workflow) return;
    const stateData = JSON.parse(workflow.state_data);
    const shortlistedIds = stateData.shortlisted_vendor_ids || [];
    
    if (shortlistedIds.length === 0) {
      alert("No vendors are shortlisted.");
      return;
    }
    
    setLoading(true);
    
    // Helper to upload sequential bids
    const uploadNextBid = (index) => {
      if (index >= shortlistedIds.length) {
        setSuccessMsg("Autofilled mock bids for all shortlisted vendors!");
        fetchBids(selectedProjectId);
        setLoading(false);
        return;
      }
      
      const vId = shortlistedIds[index];
      const vendorObj = vendors.find(v => v.id === vId);
      const vName = vendorObj ? vendorObj.vendor_name : `Vendor ${vId}`;
      const price = activeProject.budget * (0.85 + (index * 0.08));
      
      const dummyContent = `BID PROPOSAL BY ${vName.toUpperCase()}\n` +
        `Total Price Proposal: $${price.toFixed(2)} USD\n` +
        `Timeline: ${4 + index} weeks\n` +
        `Warranty: 2 Year labor and parts\n` +
        `Exclusions: standard local permits ${index === 1 ? 'and toxic debris cleanup' : ''} excluded.`;
        
      const file = new File([dummyContent], `bid_${vId}.txt`, { type: 'text/plain' });
      const formData = new FormData();
      formData.append('project_id', selectedProjectId);
      formData.append('vendor_id', vId);
      formData.append('price', price);
      formData.append('timeline', `${4 + index} weeks`);
      formData.append('warranty', '2 Year');
      formData.append('exclusions', index === 1 ? 'toxic debris cleanup' : 'permits');
      formData.append('file', file);
      
      fetch(`${API_HOST}/api/bids/upload`, {
        method: 'POST',
        headers: getHeaders(),
        body: formData
      })
        .then(res => res.json())
        .then(() => uploadNextBid(index + 1))
        .catch(err => {
          setErrorMsg(err.message);
          setLoading(false);
        });
    };
    
    uploadNextBid(0);
  };

  // Trigger evaluation agent
  const handleTriggerEvaluation = () => {
    setErrorMsg('');
    setLoading(true);

    fetch(`${API_HOST}/api/workflow/project/${selectedProjectId}/submit-approval`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ trigger_evaluation: true })
    })
      .then(res => res.json())
      .then(data => {
        setSuccessMsg("Bids evaluated by AI. Ranking and matrix compiled.");
        fetchProjects();
        fetchWorkflowState(selectedProjectId);
        fetchAuditLogs(selectedProjectId);
        fetchBids(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Submit vendor award decision
  const handleAwardVendor = (vendorId, bidId) => {
    setErrorMsg('');
    setLoading(true);

    fetch(`${API_HOST}/api/workflow/project/${selectedProjectId}/submit-approval`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ selected_vendor_id: vendorId, selected_bid_id: bidId })
    })
      .then(res => res.json())
      .then(data => {
        setSuccessMsg("Award decision saved. Negotiation risk report generated.");
        fetchProjects();
        fetchWorkflowState(selectedProjectId);
        fetchAuditLogs(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Sign contract
  const handleSignContract = () => {
    setErrorMsg('');
    setLoading(true);

    fetch(`${API_HOST}/api/workflow/project/${selectedProjectId}/submit-approval`, {
      method: 'POST',
      headers: { ...getHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ approve_contract: true })
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to sign and execute contract.");
        return res.json();
      })
      .then(data => {
        setSuccessMsg("Contract fully executed and signed! Work is officially awarded.");
        fetchProjects();
        fetchWorkflowState(selectedProjectId);
        fetchAuditLogs(selectedProjectId);
        fetchContract(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Upload payment invoice
  const handleUploadInvoice = (e) => {
    e.preventDefault();
    if (!invoiceFile && !invoiceText) {
      alert("Please select a file or type raw invoice text.");
      return;
    }
    setErrorMsg('');
    setLoading(true);

    const fileToUpload = invoiceFile || new File([invoiceText], "invoice.txt", { type: "text/plain" });

    const formData = new FormData();
    formData.append('contract_id', contract.id);
    formData.append('invoice_amount', parseFloat(invoiceAmount));
    formData.append('milestone_name', invoiceMilestone);
    formData.append('file', fileToUpload);

    fetch(`${API_HOST}/api/payments/upload`, {
      method: 'POST',
      headers: getHeaders(),
      body: formData
    })
      .then(res => {
        if (!res.ok) return res.json().then(e => { throw new Error(e.detail || "Upload failed") });
        return res.json();
      })
      .then(data => {
        setSuccessMsg(`Invoice submitted. AI validated payment status.`);
        setInvoiceAmount('');
        setInvoiceText('');
        setInvoiceFile(null);
        fetchPayments(contract.id);
        fetchAuditLogs(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Approve invoice payment
  const handleApprovePayment = (pId) => {
    setErrorMsg('');
    setLoading(true);
    fetch(`${API_HOST}/api/payments/${pId}/approve`, { method: 'POST', headers: getHeaders() })
      .then(res => res.json())
      .then(() => {
        setSuccessMsg("Invoice payment approved for disbursement.");
        fetchPayments(contract.id);
        fetchAuditLogs(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Reject invoice payment
  const handleRejectPayment = (pId) => {
    setErrorMsg('');
    setLoading(true);
    fetch(`${API_HOST}/api/payments/${pId}/reject`, { method: 'POST', headers: getHeaders() })
      .then(res => res.json())
      .then(() => {
        setSuccessMsg("Invoice rejected. Vendor notified to resolve anomalies.");
        fetchPayments(contract.id);
        fetchAuditLogs(selectedProjectId);
      })
      .catch(err => setErrorMsg(err.message))
      .finally(() => setLoading(false));
  };

  // Parse state data JSON safely
  const parseStateData = () => {
    if (!workflow || !workflow.state_data) return {};
    try {
      return JSON.parse(workflow.state_data);
    } catch(e) {
      return {};
    }
  };

  // Get status node completion index for progress tracker
  const getWorkflowStepIndex = () => {
    if (!workflow) return 0;
    const node = workflow.current_node;
    const steps = [
      "INTAKE", "PREQUAL", "HUMAN_SHORTLIST_APPROVAL", 
      "TENDER_PACK", "RECEIVE_BIDS", "BID_EVALUATION", 
      "HUMAN_DECISION", "NEGOTIATION", "HUMAN_CONTRACT_APPROVAL", 
      "CONTRACT_AWARD", "PAYMENT_VALIDATION", "COMPLETED"
    ];
    return steps.indexOf(node);
  };

  // Render auth page if no token
  if (!token) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1rem' }}>
        <div className="glass-panel" style={{ width: '400px', padding: '2.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <span style={{ fontSize: '2.5rem', fontWeight: 800, background: 'linear-gradient(135deg, #fff 0%, var(--accent-cyan) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              TenderOps AI
            </span>
          </div>
          <p style={{ textAlign: 'center', color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem' }}>
            Human-in-the-loop AI Assistant for Commercial Tendering & Payment Validation.
          </p>
          
          {errorMsg && <div className="glass-panel" style={{ background: 'rgba(255, 118, 117, 0.1)', borderColor: 'var(--accent-red)', padding: '0.75rem', marginBottom: '1rem', color: 'var(--accent-red)', fontSize: '0.85rem' }}>{errorMsg}</div>}
          
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" required className="form-control" placeholder="operator@tenderops.ai" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" required className="form-control" placeholder="••••••••" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} />
            </div>
            <button type="submit" disabled={loading} className="btn btn-accent" style={{ width: '100%', marginTop: '1rem' }}>
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </form>
          
          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>
            <p>Demo accounts (password: login credential name + "123"):</p>
            <p style={{ fontFamily: 'monospace' }}>operator@tenderops.ai | manager@tenderops.ai | admin@tenderops.ai</p>
          </div>
        </div>
      </div>
    );
  }

  // App Layout
  const stateData = parseStateData();
  const stepIndex = getWorkflowStepIndex();
  const currentAgent = workflow ? AGENT_DETAILS[workflow.current_node] : null;

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <span>TenderOps AI</span>
        </div>
        
        <div className="sidebar-nav">
          <div className={`nav-item ${activeTab === 'projects' ? 'active' : ''}`} onClick={() => setActiveTab('projects')}>
            <Icons.Building /> Projects & Scope Intake
          </div>
          
          {selectedProjectId && (
            <>
              <div className={`nav-item ${activeTab === 'prequal' ? 'active' : ''}`} onClick={() => setActiveTab('prequal')}>
                <Icons.ShieldAlert /> 1. Vendor Prequal
              </div>
              <div className={`nav-item ${activeTab === 'tender_pack' ? 'active' : ''}`} onClick={() => setActiveTab('tender_pack')}>
                <Icons.FileText /> 2. Tender ITT Pack
              </div>
              <div className={`nav-item ${activeTab === 'bid_eval' ? 'active' : ''}`} onClick={() => setActiveTab('bid_eval')}>
                <Icons.BarChart /> 3. Bid Eval Matrix
              </div>
              <div className={`nav-item ${activeTab === 'negotiate' ? 'active' : ''}`} onClick={() => setActiveTab('negotiate')}>
                <Icons.Award /> 4. Contract Risk Review
              </div>
              <div className={`nav-item ${activeTab === 'payment' ? 'active' : ''}`} onClick={() => setActiveTab('payment')}>
                <Icons.CreditCard /> 5. Payment Audit
              </div>
            </>
          )}
        </div>

        <div className="user-profile">
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#fff' }}>{user?.name}</span>
            <span className={`badge badge-${user?.role}`} style={{ alignSelf: 'flex-start', marginTop: '0.2rem', padding: '0.1rem 0.4rem', fontSize: '0.65rem' }}>{user?.role}</span>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>Sign Out</button>
        </div>
      </div>

      {/* Main Panel */}
      <div className="main-content">
        {/* Messages */}
        {errorMsg && <div className="glass-panel" style={{ background: 'rgba(255, 118, 117, 0.1)', borderColor: 'var(--accent-red)', color: 'var(--accent-red)', padding: '0.75rem', marginBottom: '1rem' }}>{errorMsg}</div>}
        {successMsg && <div className="glass-panel" style={{ background: 'rgba(0, 184, 148, 0.1)', borderColor: 'var(--accent-green)', color: 'var(--accent-green)', padding: '0.75rem', marginBottom: '1rem' }} onClick={() => setSuccessMsg('')}>{successMsg}</div>}

        {/* Global Project Selector */}
        {projects.length > 0 && (
          <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem' }}>
            <div>
              <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase' }}>Active Demo Project:</span>
              <select className="form-control" style={{ width: 'auto', display: 'inline-block', marginLeft: '1rem', background: '#1e293b' }} value={selectedProjectId || ''} onChange={e => setSelectedProjectId(parseInt(e.target.value))}>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.building_name} - {p.service_type} (${p.budget.toLocaleString()})</option>
                ))}
              </select>
            </div>
            {activeProject && (
              <div>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Workflow State: </span>
                <span className="badge badge-pending" style={{ background: 'rgba(0, 242, 254, 0.1)', color: 'var(--accent-cyan)' }}>{workflow?.current_node}</span>
              </div>
            )}
          </div>
        )}

        {/* Active Project Workflow Tracker Visual */}
        {activeProject && workflow && (
          <div className="glass-panel" style={{ padding: '1rem 1.5rem' }}>
            <div className="workflow-tracker">
              <div className={`workflow-step ${stepIndex >= 0 ? 'completed' : ''} ${workflow.current_node === 'INTAKE' ? 'active' : ''}`}>
                <div className="step-bubble">1</div>
                <div className="step-label">Intake</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 1 ? 'completed' : ''} ${workflow.current_node === 'PREQUAL' ? 'active' : ''}`}>
                <div className="step-bubble">2</div>
                <div className="step-label">Prequal</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 2 ? 'completed' : ''} ${workflow.current_node === 'HUMAN_SHORTLIST_APPROVAL' ? 'active' : ''}`}>
                <div className="step-bubble">3</div>
                <div className="step-label">Shortlist Gate</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 3 ? 'completed' : ''} ${workflow.current_node === 'TENDER_PACK' ? 'active' : ''}`}>
                <div className="step-bubble">4</div>
                <div className="step-label">Tender Pack</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 4 ? 'completed' : ''} ${workflow.current_node === 'RECEIVE_BIDS' ? 'active' : ''}`}>
                <div className="step-bubble">5</div>
                <div className="step-label">Bids Recv</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 5 ? 'completed' : ''} ${workflow.current_node === 'BID_EVALUATION' ? 'active' : ''}`}>
                <div className="step-bubble">6</div>
                <div className="step-label">Bid Eval</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 6 ? 'completed' : ''} ${workflow.current_node === 'HUMAN_DECISION' ? 'active' : ''}`}>
                <div className="step-bubble">7</div>
                <div className="step-label">Award Gate</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 7 ? 'completed' : ''} ${workflow.current_node === 'NEGOTIATION' ? 'active' : ''}`}>
                <div className="step-bubble">8</div>
                <div className="step-label">Negotiation</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 8 ? 'completed' : ''} ${workflow.current_node === 'HUMAN_CONTRACT_APPROVAL' ? 'active' : ''}`}>
                <div className="step-bubble">9</div>
                <div className="step-label">Contract Gate</div>
              </div>
              <div className={`workflow-step ${stepIndex >= 9 ? 'completed' : ''} ${workflow.current_node === 'PAYMENT_VALIDATION' ? 'active' : ''}`}>
                <div className="step-bubble">10</div>
                <div className="step-label">Payment Audit</div>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE AI AGENT FIGURE */}
        {activeProject && currentAgent && (
          <div className="glass-panel highlighted" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'linear-gradient(135deg, rgba(0, 242, 254, 0.08) 0%, rgba(15, 23, 42, 0.9) 100%)' }}>
            <div style={{ background: 'rgba(0, 242, 254, 0.1)', padding: '0.75rem', borderRadius: '12px', border: '1px solid var(--accent-cyan)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icons.Robot />
            </div>
            <div style={{ flexGrow: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#fff' }}>{currentAgent.name}</h3>
                <span className="badge" style={{ background: 'rgba(0, 242, 254, 0.15)', color: 'var(--accent-cyan)', fontSize: '0.7rem' }}>{currentAgent.role}</span>
              </div>
              <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.9rem', color: '#94a3b8' }}>
                {currentAgent.description}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                <span className="pulse-dot" style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-cyan)', display: 'inline-block', boxShadow: '0 0 8px var(--accent-cyan)', animation: 'pulseGlow 1.5s infinite' }}></span>
                <strong>Status:</strong> {currentAgent.status}
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Project Scope Intake */}
        {activeTab === 'projects' && (
          <div className="dashboard-grid">
            {/* Create Project Form */}
            <div className="glass-panel">
              <h2 className="section-title"><Icons.Building /> Create New Tender Scope</h2>
              <form onSubmit={handleCreateProject}>
                <div className="form-group">
                  <label>Building Name</label>
                  <input type="text" required className="form-control" placeholder="E.g. Empire State Tower B" value={buildingName} onChange={e => setBuildingName(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Service Type</label>
                    <select className="form-control" value={serviceType} onChange={e => setServiceType(e.target.value)}>
                      <option value="HVAC">HVAC Services</option>
                      <option value="Electrical">Electrical Works</option>
                      <option value="Plumbing">Plumbing Upgrades</option>
                      <option value="Roofing">Roof Repair/Replacement</option>
                      <option value="Elevator">Elevator Maintenance</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Urgency Level</label>
                    <select className="form-control" value={urgency} onChange={e => setUrgency(e.target.value)}>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Project Budget (USD)</label>
                  <input type="number" required className="form-control" placeholder="E.g. 150000" value={budget} onChange={e => setBudget(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Raw Scope & Operator Notes</label>
                  <textarea className="form-control" rows="5" required placeholder="E.g. The main chiller room on floor 3 is experiencing overheating. We need full maintenance, replacement of valves, pressure testing, and validation of thermostat linkages..." value={scope} onChange={e => setScope(e.target.value)}></textarea>
                </div>
                <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>Initiate AI Multi-Agent Workflow</button>
              </form>
            </div>

            {/* Display Active Scope Details */}
            <div className="glass-panel">
              <h2>Active Project Details</h2>
              {activeProject ? (
                <div>
                  <div style={{ borderBottom: '1px solid var(--border-glass)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{activeProject.building_name}</h3>
                    <p style={{ margin: '0.2rem 0', color: '#64748b', fontSize: '0.85rem' }}>Service: <strong>{activeProject.service_type}</strong> | Budget: <strong>${activeProject.budget.toLocaleString()}</strong></p>
                  </div>
                  
                  <h4>Structured Scope of Work (AI Generated)</h4>
                  <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-glass)', maxHeight: '300px', overflowY: 'auto', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
                    {activeProject.scope || 'No scope details generated yet.'}
                  </div>

                  {stateData.intake_result?.missing_questions?.length > 0 && (
                    <div className="ai-advice-card" style={{ borderColor: 'var(--accent-yellow)', background: 'rgba(253, 203, 110, 0.05)' }}>
                      <div className="ai-header" style={{ color: 'var(--accent-yellow)' }}>
                        <Icons.Sparkles /> Missing Details Identified by AI
                      </div>
                      <ul style={{ paddingLeft: '1.25rem', margin: '0.5rem 0 0 0', fontSize: '0.85rem' }}>
                        {stateData.intake_result.missing_questions.map((q, idx) => (
                          <li key={idx} style={{ marginBottom: '0.25rem' }}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {stateData.intake_result && (
                    <div className="ai-advice-card">
                      <div className="ai-header">
                        <Icons.Sparkles /> Intake Recommendation Details
                      </div>
                      <p style={{ margin: 0, fontSize: '0.85rem' }}>{stateData.intake_result.reasoning}</p>
                      <div className="confidence-indicator">
                        Confidence: {(stateData.intake_result.confidence_score * 100).toFixed(0)}%
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>Please select or create a project to load the dashboard.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Vendor Prequalification */}
        {activeTab === 'prequal' && activeProject && (
          <div className="glass-panel">
            <h2 className="section-title"><Icons.ShieldAlert /> 1. Vendor Compliance & Shortlist Selection</h2>
            <p style={{ color: '#64748b', marginTop: '-1rem', marginBottom: '1.5rem' }}>
              The Prequalification Agent has evaluated active vendors in the database. Select qualified vendors to compile the shortlist.
            </p>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Vendor Name</th>
                    <th>Trade</th>
                    <th>Compliance Score</th>
                    <th>Risk Score</th>
                    <th>Prequal Status</th>
                    <th>Prequal Justification</th>
                    <th style={{ textAlign: 'center' }}>Select Shortlist</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map(v => {
                    const evalRes = stateData.prequal_results?.[v.id] || {};
                    const isQualified = evalRes.status === 'QUALIFIED' || (v.insurance_valid && v.license_valid);
                    
                    return (
                      <tr key={v.id}>
                        <td><strong>{v.vendor_name}</strong></td>
                        <td>{v.trade}</td>
                        <td><span style={{ color: isQualified ? 'var(--accent-green)' : 'var(--accent-red)', fontWeight: 700 }}>{(v.compliance_score * 100).toFixed(0)}%</span></td>
                        <td>{(v.risk_score * 100).toFixed(0)}%</td>
                        <td>
                          <span className={`badge badge-${isQualified ? 'qualified' : 'rejected'}`}>
                            {isQualified ? 'Qualified' : 'Rejected'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.8rem', maxWidth: '300px', color: '#94a3b8' }}>
                          {evalRes.justification || (isQualified ? "All compliance docs valid." : "Missing active licensing/insurance.")}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <input 
                            type="checkbox" 
                            disabled={workflow.current_node !== 'HUMAN_SHORTLIST_APPROVAL'}
                            id={`shortlist-check-${v.id}`}
                            className="shortlist-checkbox"
                            style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                            defaultChecked={stateData.shortlisted_vendor_ids?.includes(v.id)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {workflow.current_node === 'HUMAN_SHORTLIST_APPROVAL' && (
              <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => {
                    const checkedIds = Array.from(document.querySelectorAll('.shortlist-checkbox:checked'))
                      .map(cb => parseInt(cb.id.replace('shortlist-check-', '')));
                    handleSubmitShortlist(checkedIds);
                  }}
                  className="btn btn-accent"
                >
                  Approve Shortlist & Generate ITT Package
                </button>
              </div>
            )}

            {stateData.shortlisted_vendor_ids && (
              <div className="ai-advice-card" style={{ marginTop: '2rem' }}>
                <div className="ai-header" style={{ color: 'var(--accent-purple)' }}>
                  <Icons.User /> Shortlist Gate: Human Decision Recorded
                </div>
                <p style={{ margin: 0, fontSize: '0.85rem' }}>
                  A human operator approved the shortlist on this project. Shortlisted vendor IDs: <strong>{stateData.shortlisted_vendor_ids.join(", ")}</strong>.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Tender Package Viewer & Bid Submission */}
        {activeTab === 'tender_pack' && activeProject && (
          <div className="dashboard-grid">
            {/* ITT Document View */}
            <div className="glass-panel">
              <h2 className="section-title"><Icons.FileText /> Invitation to Tender Package (ITT)</h2>
              {stateData.tender_pack_result ? (
                <div>
                  <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border-glass)', maxHeight: '400px', overflowY: 'auto', fontSize: '0.9rem', whiteSpace: 'pre-line', fontFamily: 'monospace' }}>
                    {stateData.tender_pack_result.tender_document}
                  </div>
                  <h4 style={{ marginTop: '1.5rem' }}>Required Bid Template structure:</h4>
                  <pre style={{ background: '#090d16', padding: '0.75rem', borderRadius: '6px', fontSize: '0.8rem', border: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'pre-wrap' }}>
                    {stateData.tender_pack_result.submission_template}
                  </pre>
                </div>
              ) : (
                <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>The workflow has not reached the Tender Pack generation stage yet.</p>
              )}
            </div>

            {/* Bids Submission / Uploads */}
            <div className="glass-panel">
              <h2>Vendor Bid Submissions</h2>
              
              {workflow.current_node === 'RECEIVE_BIDS' && (
                <div style={{ marginBottom: '2rem', padding: '1rem', border: '1px dashed var(--accent-cyan)', borderRadius: '8px', background: 'rgba(0, 242, 254, 0.02)' }}>
                  <h4 style={{ marginTop: 0, color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Icons.Sparkles /> Quick Demo Autofill
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: '#94a3b8', margin: '0 0 1rem 0' }}>
                    Upload complete mock bids automatically for the shortlisted vendors to speed up your evaluation flow.
                  </p>
                  <button onClick={handleAutofillBids} disabled={loading} className="btn btn-accent" style={{ width: '100%' }}>
                    Autofill Shortlisted Vendor Bids
                  </button>
                </div>
              )}

              {/* Upload Form */}
              {workflow.current_node === 'RECEIVE_BIDS' && (
                <form onSubmit={handleUploadBid} className="glass-panel" style={{ background: 'rgba(0,0,0,0.2)', padding: '1.25rem' }}>
                  <h4>Upload Contractor Bid File</h4>
                  <div className="form-group">
                    <label>Select Shortlisted Vendor</label>
                    <select className="form-control" required value={uploadVendorId} onChange={e => setUploadVendorId(e.target.value)}>
                      <option value="">-- Choose Vendor --</option>
                      {stateData.shortlisted_vendor_ids?.map(vId => {
                        const v = vendors.find(vd => vd.id === vId);
                        return <option key={vId} value={vId}>{v?.vendor_name || `Vendor #${vId}`}</option>;
                      })}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Proposed Price ($)</label>
                      <input type="number" required className="form-control" value={uploadPrice} onChange={e => setUploadPrice(e.target.value)} placeholder="E.g. 135000" />
                    </div>
                    <div className="form-group">
                      <label>Timeline Description</label>
                      <input type="text" className="form-control" value={uploadTimeline} onChange={e => setUploadTimeline(e.target.value)} placeholder="6 weeks" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Warranty Terms</label>
                      <input type="text" className="form-control" value={uploadWarranty} onChange={e => setUploadWarranty(e.target.value)} placeholder="2 years warranty" />
                    </div>
                    <div className="form-group">
                      <label>Exclusions</label>
                      <input type="text" className="form-control" value={uploadExclusions} onChange={e => setUploadExclusions(e.target.value)} placeholder="Permits excluded" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Bid Proposal Document (.txt, .pdf, .json)</label>
                    <input type="file" required className="form-control" onChange={e => setUploadFile(e.target.files[0])} />
                  </div>
                  <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%' }}>Upload Bid</button>
                </form>
              )}

              {/* Uploaded Bids List */}
              <h4 style={{ marginTop: '1.5rem' }}>Submissions Log</h4>
              {bids.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {bids.map(b => {
                    const vendorObj = vendors.find(v => v.id === b.vendor_id);
                    return (
                      <div key={b.id} style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-glass)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ color: '#fff' }}>{vendorObj?.vendor_name || `Vendor #${b.vendor_id}`}</strong>
                          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.1rem' }}>
                            Price: <strong>${b.price.toLocaleString()}</strong> | Timeline: <strong>{b.timeline}</strong>
                          </div>
                        </div>
                        <span className="badge badge-qualified" style={{ background: 'rgba(0,184,148,0.1)' }}>Uploaded</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No bids uploaded for this project yet.</p>
              )}

              {workflow.current_node === 'RECEIVE_BIDS' && bids.length > 0 && (
                <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button onClick={handleTriggerEvaluation} className="btn btn-accent">
                    Trigger AI Bid Evaluation & Ranking
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Bid Comparison Matrix */}
        {activeTab === 'bid_eval' && activeProject && (
          <div className="glass-panel">
            <h2 className="section-title"><Icons.BarChart /> 3. Bid Evaluation Matrix & Award Gate</h2>
            
            {workflow.current_node === 'HUMAN_DECISION' && (
              <div className="ai-advice-card" style={{ borderColor: 'var(--accent-yellow)', background: 'rgba(253, 203, 110, 0.05)', marginBottom: '1.5rem' }}>
                <div className="ai-header" style={{ color: 'var(--accent-yellow)' }}>
                  <Icons.ShieldAlert /> Human Approval Gate: Award Contract
                </div>
                {user?.role === 'operator' ? (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--accent-red)' }}>
                    <strong>Access Denied:</strong> Your current role is <strong>Operator</strong>. Only a <strong>Manager</strong> or <strong>Admin</strong> has the permission to make the award selection. Please log out and sign back in as the Manager account (manager@tenderops.ai) to complete this step.
                  </p>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.85rem' }}>
                    Review the AI-extracted metrics below. As a <strong>{user?.role.toUpperCase()}</strong>, you are authorized to click <strong>"Award Contract"</strong> to select the winning bid.
                  </p>
                )}
              </div>
            )}

            {bids.length > 0 ? (
              <div>
                <div className="table-container" style={{ border: '1px solid var(--border-glass)', borderRadius: '8px', background: 'rgba(0,0,0,0.2)' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Vendor Name</th>
                        <th>Proposed Cost</th>
                        <th>Timeline</th>
                        <th>Warranty Length</th>
                        <th>Exclusions Found</th>
                        <th>AI Score</th>
                        <th>Risk Flags & Anomaly Alert</th>
                        {workflow.current_node === 'HUMAN_DECISION' && user?.role !== 'operator' && <th style={{ textAlign: 'center' }}>Action</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {bids.map(b => {
                        const vendorObj = vendors.find(v => v.id === b.vendor_id);
                        const risks = b.risk_flags ? JSON.parse(b.risk_flags) : [];
                        return (
                          <tr key={b.id}>
                            <td><strong>{vendorObj?.vendor_name}</strong></td>
                            <td><strong style={{ color: '#fff' }}>${b.price.toLocaleString()}</strong></td>
                            <td>{b.timeline}</td>
                            <td>{b.warranty}</td>
                            <td style={{ color: '#ff7675' }}>{b.exclusions}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span style={{ fontSize: '1rem', fontWeight: 800, color: b.ai_score >= 80 ? 'var(--accent-green)' : 'var(--accent-yellow)' }}>
                                  {b.ai_score}
                                </span>
                                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>/100</span>
                              </div>
                            </td>
                            <td>
                              {risks.length > 0 ? (
                                <ul style={{ margin: 0, paddingLeft: '1rem', color: 'var(--accent-red)', fontSize: '0.75rem' }}>
                                  {risks.map((r, i) => <li key={i}>{r}</li>)}
                                </ul>
                              ) : (
                                <span style={{ color: 'var(--accent-green)', fontSize: '0.75rem', fontWeight: 600 }}>🟢 No major risk flags</span>
                              )}
                            </td>
                            {workflow.current_node === 'HUMAN_DECISION' && user?.role !== 'operator' && (
                              <td style={{ textAlign: 'center' }}>
                                <button 
                                  onClick={() => handleAwardVendor(b.vendor_id, b.id)}
                                  className="btn btn-accent" 
                                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                                >
                                  Award Contract
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {stateData.selected_vendor_id && (
                  <div className="ai-advice-card" style={{ marginTop: '2rem' }}>
                    <div className="ai-header" style={{ color: 'var(--accent-purple)' }}>
                      <Icons.User /> Award Decision Node: Human Choice Logged
                    </div>
                    <p style={{ margin: 0, fontSize: '0.85rem' }}>
                      A human manager awarded the tender contract on this project. Selected Vendor ID: <strong>{stateData.selected_vendor_id}</strong>.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>No bids have been evaluated yet. Complete the Tender Pack and upload bids first.</p>
            )}
          </div>
        )}

        {/* Tab 5: Contract Review & Negotiations */}
        {activeTab === 'negotiate' && activeProject && (
          <div className="dashboard-grid">
            {/* Risk Report */}
            <div className="glass-panel">
              <h2 className="section-title"><Icons.Award /> AI Contract Negotiation Advice</h2>
              {stateData.negotiation_result ? (
                <div>
                  <div style={{ background: 'rgba(0,0,0,0.3)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border-glass)', maxHeight: '400px', overflowY: 'auto', fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
                    {stateData.negotiation_result.risk_report}
                  </div>
                  <div className="confidence-indicator" style={{ marginTop: '1rem' }}>
                    AI Confidence: {(stateData.negotiation_result.confidence_score * 100).toFixed(0)}%
                  </div>
                </div>
              ) : (
                <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>The workflow has not reached the contract negotiation phase yet.</p>
              )}
            </div>

            {/* Contract Document and Signoff */}
            <div className="glass-panel">
              <h2>Savings Opportunities & Executed Contract</h2>
              
              {stateData.negotiation_result && (
                <div>
                  <ul style={{ paddingLeft: '1.25rem', lineHeight: '1.7', fontSize: '0.95rem', marginBottom: '2rem' }}>
                    {stateData.negotiation_result.savings_opportunities?.map((o, idx) => (
                      <li key={idx} style={{ marginBottom: '0.75rem', color: '#e2e8f0' }}>
                        <span style={{ color: 'var(--accent-cyan)', marginRight: '0.2rem' }}>★</span> {o}
                      </li>
                    ))}
                  </ul>

                  {/* VISUAL CONTRACT DOCUMENT FIGURE */}
                  <div className="contract-document-paper" style={{ background: '#f8fafc', color: '#0f172a', padding: '2rem', borderRadius: '8px', border: '1px solid #cbd5e1', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', fontFamily: 'serif', position: 'relative' }}>
                    <div style={{ border: '2px double #94a3b8', padding: '1.5rem', height: '100%' }}>
                      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <h2 style={{ color: '#0f172a', margin: 0, fontSize: '1.35rem', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'serif' }}>Commercial Service Agreement</h2>
                        <span style={{ fontSize: '0.75rem', color: '#475569', fontStyle: 'italic' }}>TenderOps Managed Contract Reference #{activeProject.id}</span>
                      </div>
                      
                      <div style={{ fontSize: '0.8rem', lineHeight: '1.5', color: '#334155' }}>
                        <p><strong>CLIENT:</strong> Building Management Office for <u>{activeProject.building_name}</u></p>
                        <p><strong>CONTRACTOR:</strong> <u>{vendors.find(v => v.id === stateData.selected_vendor_id)?.vendor_name || 'Selected Vendor'}</u></p>
                        <p><strong>SCOPE SUMMARY:</strong> Contractor agrees to provide comprehensive <u>{activeProject.service_type}</u> services matching the approved project specifications.</p>
                        <p><strong>CONTRACT PRICE:</strong> <u>${bids.find(b => b.id === stateData.selected_bid_id)?.price.toLocaleString() || '---'} USD</u></p>
                        <p><strong>BILLING METHOD:</strong> Strictly restricted to the 3-Milestone payment schedule. Extra surcharges, hidden processing fees, or unapproved administrative charges are declared null and void.</p>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2.5rem', borderTop: '1px solid #cbd5e1', paddingTop: '1rem', fontSize: '0.75rem' }}>
                        <div>
                          <p style={{ margin: 0 }}>Client Representative:</p>
                          {workflow.current_node === 'PAYMENT_VALIDATION' || contract?.signed_status ? (
                            <strong style={{ color: '#059669', fontFamily: 'cursive', fontSize: '1rem' }}>Jane Manager (Executed)</strong>
                          ) : (
                            <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Awaiting Manager Signature...</span>
                          )}
                        </div>
                        <div>
                          <p style={{ margin: 0 }}>Contractor Representative:</p>
                          <strong style={{ color: '#475569', fontFamily: 'cursive', fontSize: '1rem' }}>{vendors.find(v => v.id === stateData.selected_vendor_id)?.vendor_name.split(' ')[0] || 'Contractor'} (Signed)</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {workflow.current_node === 'HUMAN_CONTRACT_APPROVAL' ? (
                    <div style={{ marginTop: '2rem' }}>
                      {user?.role !== 'operator' ? (
                        <button onClick={handleSignContract} className="btn btn-success" style={{ width: '100%' }}>
                          Sign & Approve Contract Award
                        </button>
                      ) : (
                        <p style={{ textAlign: 'center', color: '#ff7675', fontSize: '0.85rem' }}>
                          Only Managers or Administrators are authorized to sign and execute contracts. Please switch user to approve.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div style={{ marginTop: '1.5rem', background: 'rgba(0, 184, 148, 0.1)', border: '1px solid var(--accent-green)', padding: '1rem', borderRadius: '8px', color: 'var(--accent-green)', fontWeight: 600, textAlign: 'center' }}>
                      🟢 Contract Signed & Executed. Currently in Payment Auditing phase.
                    </div>
                  )}
                </div>
              )}
              {!stateData.negotiation_result && (
                <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>Negotiation data not generated yet.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 6: Payment Audit & Validation */}
        {activeTab === 'payment' && activeProject && (
          <div className="dashboard-grid">
            {/* Invoice uploads / submission */}
            <div className="glass-panel">
              <h2 className="section-title"><Icons.CreditCard /> Submit Contractor Invoice</h2>
              {contract ? (
                <div>
                  <p style={{ color: '#64748b', marginTop: '-1rem' }}>
                    Audit invoice amounts against contract payment schedule milestones.
                  </p>
                  
                  <div style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-glass)', marginBottom: '1.5rem' }}>
                    <h4 style={{ marginTop: 0 }}>Approved Milestone Schedule</h4>
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.85rem' }}>
                      {JSON.parse(contract.payment_schedule).map((ms, idx) => (
                        <li key={idx} style={{ marginBottom: '0.3rem' }}>
                          <strong>{ms.name}</strong>: ${ms.amount.toLocaleString()} ({ms.description})
                        </li>
                      ))}
                    </ul>
                  </div>

                  <form onSubmit={handleUploadInvoice} className="glass-panel" style={{ background: 'rgba(0,0,0,0.1)' }}>
                    <div className="form-group">
                      <label>Invoice Billing Milestone Name</label>
                      <select required className="form-control" value={invoiceMilestone} onChange={e => setInvoiceMilestone(e.target.value)}>
                        <option value="">-- Choose Milestone --</option>
                        {JSON.parse(contract.payment_schedule).map((ms, idx) => (
                          <option key={idx} value={ms.name}>{ms.name}</option>
                        ))}
                        <option value="Unapproved Milestone Fee">Unapproved Milestone Fee (Demonstrate Anomaly)</option>
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label>Invoice Amount Claimed ($)</label>
                      <input type="number" required className="form-control" placeholder="E.g. 28500" value={invoiceAmount} onChange={e => setInvoiceAmount(e.target.value)} />
                    </div>

                    <div className="form-group">
                      <label>Raw Invoice Text / File Content (Simulate text file upload)</label>
                      <textarea className="form-control" rows="4" placeholder="E.g. Apex HVAC Invoice #102. Billing for mobilization milestone. Base: $28500. Administrative processing surcharge fee: $1200..." value={invoiceText} onChange={e => setInvoiceText(e.target.value)}></textarea>
                    </div>

                    <div className="form-group">
                      <label>Invoice Document File (.txt, .pdf)</label>
                      <input type="file" className="form-control" onChange={e => setInvoiceFile(e.target.files[0])} />
                    </div>

                    <button type="submit" disabled={loading} className="btn btn-accent" style={{ width: '100%' }}>
                      Submit & Run AI Audit
                    </button>
                  </form>
                </div>
              ) : (
                <p style={{ color: '#64748b', textAlign: 'center', marginTop: '3rem' }}>No contract active. Approve contract award first.</p>
              )}
            </div>

            {/* Payment history and validation reports */}
            <div className="glass-panel">
              <h2>Invoice Audit Logs & Decisions</h2>
              {payments.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {payments.map(p => (
                    <div key={p.id} className="glass-panel" style={{ padding: '1rem', borderLeft: p.anomaly_flag ? '4px solid var(--accent-red)' : '4px solid var(--accent-green)', background: 'rgba(15,23,42,0.4)', margin: 0 }}>
                      <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Invoice #{p.id} - ${p.invoice_amount.toLocaleString()}</span>
                        <span className={`badge badge-${p.status === 'approved' ? 'qualified' : p.status === 'rejected' ? 'rejected' : 'pending'}`}>
                          {p.status}
                        </span>
                      </div>
                      
                      {p.anomaly_flag ? (
                        <div style={{ background: 'rgba(255, 118, 117, 0.08)', border: '1px solid rgba(255, 118, 117, 0.2)', borderRadius: '6px', padding: '0.75rem', marginBottom: '1rem', color: 'var(--accent-red)', fontSize: '0.8rem' }}>
                          <strong>🔴 AI Audit Warning:</strong> {p.anomaly_reason}
                        </div>
                      ) : (
                        <div style={{ background: 'rgba(0, 184, 148, 0.08)', border: '1px solid rgba(0, 184, 148, 0.2)', borderRadius: '6px', padding: '0.75rem', marginBottom: '1rem', color: 'var(--accent-green)', fontSize: '0.8rem' }}>
                          <strong>🟢 AI Audit Success:</strong> Invoiced amount matches contract milestones. No billing anomalies found.
                        </div>
                      )}

                      {workflow.current_node === 'PAYMENT_VALIDATION' && p.status === 'pending' && user?.role !== 'operator' && (
                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-glass)', paddingTop: '0.75rem' }}>
                          <button onClick={() => handleRejectPayment(p.id)} className="btn btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                            Reject Payout
                          </button>
                          <button onClick={() => handleApprovePayment(p.id)} className="btn btn-success" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                            Approve Payout
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>No invoice payments submitted yet.</p>
              )}
            </div>
          </div>
        )}

        {/* Audit Log Pane (At bottom of dashboard) */}
        {activeProject && auditLogs.length > 0 && (
          <div className="glass-panel" style={{ marginTop: '2rem' }}>
            <h3 style={{ fontSize: '1rem', color: '#64748b', textTransform: 'uppercase', marginBottom: '1rem' }}>Live Project Event Feed & Audit Log</h3>
            <div className="audit-list">
              {auditLogs.slice().reverse().map(log => {
                const details = JSON.parse(log.details);
                return (
                  <div key={log.id} className="audit-item">
                    <div className="audit-meta">
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className={`audit-tag ${log.action.toLowerCase().includes('ai') ? 'ai' : log.action.toLowerCase().includes('human') ? 'human' : 'system'}`}>
                        {log.action} ({log.component})
                      </span>
                    </div>
                    <div style={{ color: '#fff', fontWeight: 500, fontSize: '0.85rem' }}>
                      {details.message || `Action executed: ${log.action}`}
                    </div>
                    {details.reasoning && (
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem', fontStyle: 'italic' }}>
                        AI Rationale: "{details.reasoning}" {details.confidence_score && `(Confidence: ${(details.confidence_score * 100).toFixed(0)}%)`}
                      </div>
                    )}
                    {details.risk_flags?.length > 0 && (
                      <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '0.1rem' }}>
                        Flags: {details.risk_flags.join(", ")}
                      </div>
                    )}
                    {details.anomaly_reason && (
                      <div style={{ color: 'var(--accent-red)', fontSize: '0.75rem', marginTop: '0.1rem' }}>
                        Anomaly warning: {details.anomaly_reason}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
