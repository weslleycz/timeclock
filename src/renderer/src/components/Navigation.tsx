import React from 'react'
import { Link } from 'react-router-dom'

const Navigation: React.FC = () => {
  return (
    <nav className="navbar">
      <ul className="nav-list">
        <li className="nav-item">
          <Link to="/" className="nav-link">Registro de Ponto</Link>
        </li>
        <li className="nav-item">
          <Link to="/collaborators" className="nav-link">Gerenciamento de Colaboradores</Link>
        </li>
        <li className="nav-item">
          <Link to="/reports" className="nav-link">Gerador de Relatórios</Link>
        </li>
        <li className="nav-item">
          <Link to="/database-setup" className="nav-link">Configuração do Banco de Dados</Link>
        </li>
      </ul>
    </nav>
  )
}

export default Navigation
