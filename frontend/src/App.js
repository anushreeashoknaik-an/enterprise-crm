import React, { useState, useEffect } from "react";

function App() {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [leads, setLeads] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  
  const [formData, setFormData] = useState({ name: "", email: "", password: "", role: "sales_rep" });
  const [leadData, setLeadData] = useState({ firstName: "", lastName: "", email: "", phone: "", company: "", stage: "new", value: 0, source: "website" });
  const [customerData, setCustomerData] = useState({ firstName: "", lastName: "", email: "", phone: "", company: "", industry: "", status: "active" });
  const [activityData, setActivityData] = useState({ type: "email", subject: "", description: "", leadId: "", customerId: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      fetchData(storedToken);
    }
  }, []);

  const fetchData = async (authToken) => {
    try {
      const [leadsRes, customersRes, activitiesRes, statsRes] = await Promise.all([
        fetch("http://localhost:5000/api/leads", { headers: { "Authorization": `Bearer ${authToken}` } }),
        fetch("http://localhost:5000/api/customers", { headers: { "Authorization": `Bearer ${authToken}` } }),
        fetch("http://localhost:5000/api/activities", { headers: { "Authorization": `Bearer ${authToken}` } }),
        fetch("http://localhost:5000/api/dashboard/stats", { headers: { "Authorization": `Bearer ${authToken}` } })
      ]);
      
      const leadsData = await leadsRes.json();
      const customersData = await customersRes.json();
      const activitiesData = await activitiesRes.json();
      const statsData = await statsRes.json();
      
      if (leadsData.success) setLeads(leadsData.leads);
      if (customersData.success) setCustomers(customersData.customers);
      if (activitiesData.success) setActivities(activitiesData.activities);
      if (statsData.success) setStats(statsData.stats);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? "login" : "register";
    try {
      const response = await fetch(`http://localhost:5000/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
        setMessage(`Welcome ${data.user.name}!`);
        fetchData(data.token);
      } else {
        setMessage("Error: " + data.message);
      }
    } catch (error) {
      setMessage("Error: " + error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:5000/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(leadData)
      });
      const data = await response.json();
      if (data.success) {
        setShowLeadForm(false);
        setLeadData({ firstName: "", lastName: "", email: "", phone: "", company: "", stage: "new", value: 0, source: "website" });
        fetchData(token);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleUpdateLead = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5000/api/leads/${editingLead._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(leadData)
      });
      const data = await response.json();
      if (data.success) {
        setEditingLead(null);
        setShowLeadForm(false);
        setLeadData({ firstName: "", lastName: "", email: "", phone: "", company: "", stage: "new", value: 0, source: "website" });
        fetchData(token);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteLead = async (id) => {
    if (window.confirm("Delete this lead?")) {
      await fetch(`http://localhost:5000/api/leads/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      fetchData(token);
    }
  };

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      await fetch("http://localhost:5000/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(customerData)
      });
      setShowCustomerForm(false);
      setCustomerData({ firstName: "", lastName: "", email: "", phone: "", company: "", industry: "", status: "active" });
      fetchData(token);
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateActivity = async (e) => {
    e.preventDefault();
    try {
      await fetch("http://localhost:5000/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(activityData)
      });
      setShowActivityForm(false);
      setActivityData({ type: "email", subject: "", description: "", leadId: "", customerId: "" });
      fetchData(token);
    } catch (error) {
      console.error(error);
    }
  };

  const getStageColor = (stage) => {
    const colors = { new: "#gray", contacted: "#2196F3", qualified: "#4CAF50", proposal: "#FF9800", negotiation: "#9C27B0", closed_won: "#4CAF50", closed_lost: "#f44336" };
    return colors[stage] || "#999";
  };

  const canEdit = () => user?.role === "admin" || user?.role === "manager";
  const canDelete = () => user?.role === "admin";

  if (!token || !user) {
    return (
      <div style={{ textAlign: "center", padding: "50px", fontFamily: "Arial" }}>
        <h1>🏢 Enterprise CRM System</h1>
        <div style={{ maxWidth: "400px", margin: "auto", padding: "20px", border: "1px solid #ccc", borderRadius: "10px" }}>
          <h2>{isLogin ? "Login" : "Register"}</h2>
          <form onSubmit={handleAuth}>
            {!isLogin && <input type="text" placeholder="Full Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required style={{ width: "90%", padding: "10px", margin: "10px 0" }} />}
            <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required style={{ width: "90%", padding: "10px", margin: "10px 0" }} />
            <input type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required style={{ width: "90%", padding: "10px", margin: "10px 0" }} />
            {!isLogin && (
              <select value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} style={{ width: "95%", padding: "10px", margin: "10px 0" }}>
                <option value="sales_rep">Sales Representative</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            )}
            <button type="submit" style={{ padding: "10px 30px", cursor: "pointer" }}>{isLogin ? "Login" : "Register"}</button>
          </form>
          <p><button onClick={() => setIsLogin(!isLogin)} style={{ background: "none", border: "none", color: "blue", cursor: "pointer", marginTop: "10px" }}>
            {isLogin ? "Need an account? Register" : "Already have an account? Login"}
          </button></p>
          {message && <p style={{ color: "red" }}>{message}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "Arial" }}>
      {/* Sidebar */}
      <div style={{ width: "250px", backgroundColor: "#2c3e50", color: "white", padding: "20px" }}>
        <h2 style={{ marginTop: 0 }}>🏢 CRM System</h2>
        <p>Welcome, {user.name}</p>
        <p style={{ fontSize: "12px", opacity: 0.8 }}>Role: {user.role}</p>
        <hr />
        <button onClick={() => setActiveTab("dashboard")} style={{ display: "block", width: "100%", padding: "10px", margin: "5px 0", background: activeTab === "dashboard" ? "#34495e" : "transparent", color: "white", border: "none", textAlign: "left", cursor: "pointer" }}>📊 Dashboard</button>
        <button onClick={() => setActiveTab("leads")} style={{ display: "block", width: "100%", padding: "10px", margin: "5px 0", background: activeTab === "leads" ? "#34495e" : "transparent", color: "white", border: "none", textAlign: "left", cursor: "pointer" }}>🎯 Leads & Pipeline</button>
        <button onClick={() => setActiveTab("customers")} style={{ display: "block", width: "100%", padding: "10px", margin: "5px 0", background: activeTab === "customers" ? "#34495e" : "transparent", color: "white", border: "none", textAlign: "left", cursor: "pointer" }}>👥 Customers</button>
        <button onClick={() => setActiveTab("activities")} style={{ display: "block", width: "100%", padding: "10px", margin: "5px 0", background: activeTab === "activities" ? "#34495e" : "transparent", color: "white", border: "none", textAlign: "left", cursor: "pointer" }}>📧 Activity Logs</button>
        <hr />
        <button onClick={handleLogout} style={{ display: "block", width: "100%", padding: "10px", margin: "5px 0", background: "#e74c3c", color: "white", border: "none", textAlign: "left", cursor: "pointer" }}>🚪 Logout</button>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: "30px", backgroundColor: "#f5f6fa" }}>
        {activeTab === "dashboard" && stats && (
          <div>
            <h1>Sales Dashboard</h1>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "20px", marginBottom: "30px" }}>
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}><h3>Total Leads</h3><h2>{stats.totalLeads}</h2></div>
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}><h3>Customers</h3><h2>{stats.totalCustomers}</h2></div>
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}><h3>Pipeline Value</h3><h2>${stats.pipelineValue?.toLocaleString() || 0}</h2></div>
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}><h3>Conversion Rate</h3><h2>{stats.totalLeads ? Math.round((stats.totalCustomers / stats.totalLeads) * 100) : 0}%</h2></div>
            </div>
            <div style={{ background: "white", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
              <h3>Leads by Stage</h3>
              {stats.leadsByStage?.map(item => (
                <div key={item._id} style={{ margin: "10px 0" }}><strong>{item._id}:</strong> {item.count} leads</div>
              ))}
            </div>
            <div style={{ background: "white", padding: "20px", borderRadius: "10px" }}>
              <h3>Recent Activities</h3>
              {stats.recentActivities?.map(activity => (
                <div key={activity._id} style={{ borderBottom: "1px solid #eee", padding: "10px 0" }}>📧 {activity.subject} - {new Date(activity.createdAt).toLocaleString()}</div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "leads" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><h1>Lead Pipeline</h1><button onClick={() => { setShowLeadForm(!showLeadForm); setEditingLead(null); setLeadData({ firstName: "", lastName: "", email: "", phone: "", company: "", stage: "new", value: 0, source: "website" }); }} style={{ padding: "10px 20px", cursor: "pointer", background: "#4CAF50", color: "white", border: "none", borderRadius: "5px" }}>+ Add Lead</button></div>
            
            {showLeadForm && (
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
                <h3>{editingLead ? "Edit Lead" : "New Lead"}</h3>
                <form onSubmit={editingLead ? handleUpdateLead : handleCreateLead}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                    <input placeholder="First Name" value={leadData.firstName} onChange={(e) => setLeadData({...leadData, firstName: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Last Name" value={leadData.lastName} onChange={(e) => setLeadData({...leadData, lastName: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Email" value={leadData.email} onChange={(e) => setLeadData({...leadData, email: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Phone" value={leadData.phone} onChange={(e) => setLeadData({...leadData, phone: e.target.value})} style={{ padding: "8px" }} />
                    <input placeholder="Company" value={leadData.company} onChange={(e) => setLeadData({...leadData, company: e.target.value})} style={{ padding: "8px" }} />
                    <input placeholder="Value ($)" type="number" value={leadData.value} onChange={(e) => setLeadData({...leadData, value: parseInt(e.target.value)})} style={{ padding: "8px" }} />
                    <select value={leadData.stage} onChange={(e) => setLeadData({...leadData, stage: e.target.value})} style={{ padding: "8px" }}>
                      <option value="new">New</option><option value="contacted">Contacted</option><option value="qualified">Qualified</option>
                      <option value="proposal">Proposal</option><option value="negotiation">Negotiation</option>
                      <option value="closed_won">Closed Won</option><option value="closed_lost">Closed Lost</option>
                    </select>
                    <select value={leadData.source} onChange={(e) => setLeadData({...leadData, source: e.target.value})} style={{ padding: "8px" }}>
                      <option value="website">Website</option><option value="referral">Referral</option><option value="cold_call">Cold Call</option><option value="email">Email</option><option value="social_media">Social Media</option>
                    </select>
                  </div>
                  <button type="submit" style={{ marginTop: "15px", padding: "10px 20px", cursor: "pointer" }}>Save Lead</button>
                  <button type="button" onClick={() => setShowLeadForm(false)} style={{ marginTop: "15px", marginLeft: "10px", padding: "10px 20px", cursor: "pointer" }}>Cancel</button>
                </form>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px" }}>
              {["new", "contacted", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"].map(stage => (
                <div key={stage} style={{ background: "white", borderRadius: "10px", padding: "15px", minHeight: "300px" }}>
                  <h3 style={{ borderBottom: `3px solid ${getStageColor(stage)}`, paddingBottom: "10px" }}>{stage.replace("_", " ").toUpperCase()}</h3>
                  {leads.filter(l => l.stage === stage).map(lead => (
                    <div key={lead._id} style={{ background: "#f9f9f9", margin: "10px 0", padding: "10px", borderRadius: "5px" }}>
                      <strong>{lead.firstName} {lead.lastName}</strong><br />
                      {lead.company} <br />
                      ${lead.value?.toLocaleString() || 0}<br />
                      {canEdit() && <button onClick={() => { setEditingLead(lead); setLeadData(lead); setShowLeadForm(true); }} style={{ marginTop: "5px", marginRight: "5px", padding: "5px 10px", cursor: "pointer" }}>Edit</button>}
                      {canDelete() && <button onClick={() => handleDeleteLead(lead._id)} style={{ marginTop: "5px", padding: "5px 10px", cursor: "pointer", background: "#f44336", color: "white", border: "none" }}>Delete</button>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "customers" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><h1>Customers</h1><button onClick={() => setShowCustomerForm(!showCustomerForm)} style={{ padding: "10px 20px", cursor: "pointer", background: "#4CAF50", color: "white", border: "none", borderRadius: "5px" }}>+ Add Customer</button></div>
            {showCustomerForm && (
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
                <h3>New Customer</h3>
                <form onSubmit={handleCreateCustomer}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
                    <input placeholder="First Name" value={customerData.firstName} onChange={(e) => setCustomerData({...customerData, firstName: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Last Name" value={customerData.lastName} onChange={(e) => setCustomerData({...customerData, lastName: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Email" value={customerData.email} onChange={(e) => setCustomerData({...customerData, email: e.target.value})} required style={{ padding: "8px" }} />
                    <input placeholder="Phone" value={customerData.phone} onChange={(e) => setCustomerData({...customerData, phone: e.target.value})} style={{ padding: "8px" }} />
                    <input placeholder="Company" value={customerData.company} onChange={(e) => setCustomerData({...customerData, company: e.target.value})} style={{ padding: "8px" }} />
                    <input placeholder="Industry" value={customerData.industry} onChange={(e) => setCustomerData({...customerData, industry: e.target.value})} style={{ padding: "8px" }} />
                    <select value={customerData.status} onChange={(e) => setCustomerData({...customerData, status: e.target.value})} style={{ padding: "8px" }}><option value="active">Active</option><option value="inactive">Inactive</option><option value="vip">VIP</option></select>
                  </div>
                  <button type="submit" style={{ marginTop: "15px", padding: "10px 20px", cursor: "pointer" }}>Save Customer</button>
                </form>
              </div>
            )}
            <table style={{ width: "100%", background: "white", borderRadius: "10px", overflow: "hidden" }}>
              <thead><tr style={{ background: "#2c3e50", color: "white" }}><th style={{ padding: "12px" }}>Name</th><th>Email</th><th>Company</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {customers.map(c => (<tr key={c._id}><td style={{ padding: "10px" }}>{c.firstName} {c.lastName}</td><td>{c.email}</td><td>{c.company}</td><td>{c.status}</td><td>{canDelete() && <button onClick={async () => { await fetch(`http://localhost:5000/api/customers/${c._id}`, { method: "DELETE", headers: { "Authorization": `Bearer ${token}` } }); fetchData(token); }} style={{ padding: "5px 10px", cursor: "pointer", background: "#f44336", color: "white", border: "none" }}>Delete</button>}</td></tr>))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "activities" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><h1>Activity & Email Logs</h1><button onClick={() => setShowActivityForm(!showActivityForm)} style={{ padding: "10px 20px", cursor: "pointer", background: "#4CAF50", color: "white", border: "none", borderRadius: "5px" }}>+ Log Activity</button></div>
            {showActivityForm && (
              <div style={{ background: "white", padding: "20px", borderRadius: "10px", marginBottom: "20px" }}>
                <h3>Log Activity</h3>
                <form onSubmit={handleCreateActivity}>
                  <select value={activityData.type} onChange={(e) => setActivityData({...activityData, type: e.target.value})} style={{ width: "100%", padding: "8px", marginBottom: "10px" }}><option value="email">Email</option><option value="call">Call</option><option value="meeting">Meeting</option><option value="note">Note</option></select>
                  <input placeholder="Subject" value={activityData.subject} onChange={(e) => setActivityData({...activityData, subject: e.target.value})} required style={{ width: "100%", padding: "8px", marginBottom: "10px" }} />
                  <textarea placeholder="Description" value={activityData.description} onChange={(e) => setActivityData({...activityData, description: e.target.value})} rows="3" style={{ width: "100%", padding: "8px", marginBottom: "10px" }}></textarea>
                  <select value={activityData.leadId} onChange={(e) => setActivityData({...activityData, leadId: e.target.value})} style={{ width: "100%", padding: "8px", marginBottom: "10px" }}><option value="">Select Lead (Optional)</option>{leads.map(l => <option key={l._id} value={l._id}>{l.firstName} {l.lastName}</option>)}</select>
                  <button type="submit" style={{ padding: "10px 20px", cursor: "pointer" }}>Save Activity</button>
                </form>
              </div>
            )}
            {activities.map(activity => (
              <div key={activity._id} style={{ background: "white", padding: "15px", marginBottom: "10px", borderRadius: "10px" }}>
                <strong>{activity.type?.toUpperCase()}:</strong> {activity.subject}<br />
                {activity.description}<br />
                <small style={{ color: "#666" }}>{new Date(activity.createdAt).toLocaleString()} by {activity.createdBy?.name}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
