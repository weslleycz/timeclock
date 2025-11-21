# TimeClock - Sistema de Ponto Eletrônico

Aplicação desktop desenvolvida com Electron, React e TypeScript para gerenciamento de ponto eletrônico. O sistema permite o registro de entrada e saída de funcionários com captura de foto, geração de relatórios e suporte a múltiplos bancos de dados.

## 🚀 Funcionalidades

- **Registro de Ponto**: Interface intuitiva para registrar entrada e saída.
- **Captura de Foto**: Integração com webcam para capturar foto do funcionário no momento do registro.
- **Relatórios**: Geração de relatórios de ponto em formato PDF.
- **Múltiplos Bancos de Dados**: Suporte nativo para MySQL e SQLite.
- **Configuração Dinâmica**: Interface para configuração de conexão com o banco de dados.
- **Interface Localizada**: Interface totalmente em Português (PT-BR).

## 🛠️ Tecnologias Utilizadas

- [Electron](https://www.electronjs.org/) - Framework para construção de aplicações desktop.
- [React](https://reactjs.org/) - Biblioteca para construção da interface de usuário.
- [TypeScript](https://www.typescriptlang.org/) - Superset tipado de JavaScript.
- [TypeORM](https://typeorm.io/) - ORM para interação com o banco de dados.
- [Ant Design](https://ant.design/) - Biblioteca de componentes UI.
- [React Webcam](https://www.npmjs.com/package/react-webcam) - Componente para captura de fotos.
- [jsPDF](https://github.com/parallax/jsPDF) - Biblioteca para geração de PDFs.

## 📦 Instalação

Certifique-se de ter o [Node.js](https://nodejs.org/) instalado.

```bash
# Instalar dependências
yarn install
```

## 💻 Desenvolvimento

Para iniciar a aplicação em modo de desenvolvimento:

```bash
yarn dev
```

## 🏗️ Build

Para gerar o executável da aplicação:

```bash
# Para Windows
yarn build:win

# Para macOS
yarn build:mac

# Para Linux
yarn build:linux
```

## 🗃️ Estrutura do Banco de Dados

O sistema utiliza TypeORM para gerenciar as entidades e migrações. As principais entidades são:

- **Employee**: Armazena dados dos funcionários.
- **Punch**: Armazena os registros de ponto (data, hora, tipo, foto).

## 📝 Licença

Este projeto está sob a licença MIT.
