
import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { 
  Home, 
  Briefcase, 
  FlaskConical, 
  MessageSquare, 
  UserPlus, 
  Gift, 
  User 
} from 'lucide-react';
import './MainLayout.css';

const MainLayout = () => {
    return (
        <div className="layout-container">
            <aside className="sidebar">
                <div className="logo-container">
                    <img src="/logo.png" alt="Capitalmind" className="logo" />
                </div>
                
                <nav className="nav-menu">
                    <NavLink to="/" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                        <Home size={20} />
                        <span>Home</span>
                    </NavLink>
                    
                    <NavLink to="/portfolio" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                        <Briefcase size={20} />
                        <span>Portfolios</span>
                    </NavLink>
                    
                    {/* Placeholder links directly from image description */}
                    <div className="nav-item disabled">
                        <FlaskConical size={20} />
                        <span>Experimentals</span>
                    </div>
                    
                    <div className="nav-item disabled">
                        <MessageSquare size={20} />
                        <span>Slack Archives</span>
                    </div>
                    
                    <div className="nav-item disabled">
                        <UserPlus size={20} />
                        <span>Refer a friend</span>
                    </div>
                    
                    <div className="nav-item disabled">
                        <Gift size={20} />
                        <span>Gift a subscription</span>
                    </div>
                    
                    <div className="nav-item disabled">
                        <User size={20} />
                        <span>Account</span>
                    </div>
                </nav>
                
                <div className="sidebar-footer">
                    <div className="user-initials">RN</div>
                    <div className="user-info">
                        <span className="plan-tag">CMP1Y</span>
                        <span className="validity">Valid till Apr 19, 2026</span>
                    </div>
                </div>
            </aside>
            
            <main className="content-area">
                <Outlet />
            </main>
        </div>
    );
};

export default MainLayout;
