// Configurações globais
const API_BASE_URL = window.location.origin + '/api';

// Estado global da aplicação
const AppState = {
    user: null,
    isLoggedIn: false,
    loading: false
};

// Utilitários
const Utils = {
    // Fazer requisições HTTP
    async request(url, options = {}) {
        const config = {
            method: 'GET',
            credentials: 'same-origin', // Incluir cookies de sessão
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Erro na requisição');
            }
            
            return data;
        } catch (error) {
            console.error('Erro na requisição:', error);
            throw error;
        }
    },

    // Mostrar alertas
    showAlert(message, type = 'info', container = 'alertContainer') {
        const alertContainer = document.getElementById(container);
        if (!alertContainer) return;

        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type} fade-in`;
        
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️'
        };
        
        alertDiv.innerHTML = `
            <span>${icons[type] || icons.info}</span>
            <div>${message}</div>
        `;

        // Remover alertas anteriores
        alertContainer.innerHTML = '';
        alertContainer.appendChild(alertDiv);

        // Auto-remover após 5 segundos
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.style.opacity = '0';
                setTimeout(() => {
                    if (alertDiv.parentNode) {
                        alertDiv.parentNode.removeChild(alertDiv);
                    }
                }, 300);
            }
        }, 5000);
    },

    // Formatar data
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    // Formatar data relativa
    formatRelativeDate(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = (date - now) / (1000 * 60 * 60);
        
        if (diffInHours < 24) {
            return `Hoje às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        } else if (diffInHours < 48) {
            return `Amanhã às ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        } else {
            return date.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
        }
    },

    // Validar email
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Validar BI (formato simples)
    isValidBI(bi) {
        return bi && bi.length >= 8 && /^\d+$/.test(bi);
    },

    // Validar telefone moçambicano
    isValidPhone(phone) {
        const phoneRegex = /^\+258\s?\d{2}\s?\d{6,7}$/;
        return phoneRegex.test(phone);
    },

    // Mostrar/esconder loading
    setLoading(show, elementId = 'loadingContainer') {
        const element = document.getElementById(elementId);
        if (element) {
            element.classList.toggle('hidden', !show);
        }
    },

    // Redirecionar
    redirect(url, delay = 0) {
        setTimeout(() => {
            window.location.href = url;
        }, delay);
    }
};

// Gerenciador de autenticação
const AuthManager = {
    async checkAuthStatus() {
        try {
            const response = await Utils.request(`${API_BASE_URL}/status.php`);
            
            if (response.success && response.logged_in) {
                AppState.user = response.user;
                AppState.isLoggedIn = true;
                this.updateNavigation();
            } else {
                AppState.user = null;
                AppState.isLoggedIn = false;
                this.updateNavigation();
            }
            
            return AppState.isLoggedIn;
        } catch (error) {
            console.error('Erro ao verificar status de autenticação:', error);
            return false;
        }
    },

    updateNavigation() {
        const navMenu = document.getElementById('navMenu');
        if (!navMenu) return;

        // Remover links dinâmicos existentes
        const dynamicLinks = navMenu.querySelectorAll('.nav-dynamic');
        dynamicLinks.forEach(link => link.remove());

        if (AppState.isLoggedIn) {
            // Adicionar links para usuário logado
            const reservasLink = document.createElement('li');
            reservasLink.className = 'nav-dynamic';
            reservasLink.innerHTML = '<a href="reservas.html" class="nav-link">Minhas Reservas</a>';
            
            const userInfo = document.createElement('li');
            userInfo.className = 'nav-dynamic';
            userInfo.innerHTML = `
                <div class="user-info">
                    <span class="user-name">👤 ${AppState.user.nome}</span>
                    <a href="#" class="logout-btn" onclick="AuthManager.logout()">Sair</a>
                </div>
            `;

            navMenu.appendChild(reservasLink);
            navMenu.appendChild(userInfo);
        } else {
            // Adicionar links para usuário não logado
            const loginLink = document.createElement('li');
            loginLink.className = 'nav-dynamic';
            loginLink.innerHTML = '<a href="login.html" class="nav-link">Entrar</a>';
            
            const registerLink = document.createElement('li');
            registerLink.className = 'nav-dynamic';
            registerLink.innerHTML = '<a href="registro.html" class="nav-link">Registrar</a>';

            navMenu.appendChild(loginLink);
            navMenu.appendChild(registerLink);
        }
    },

    async logout() {
        try {
            await Utils.request(`${API_BASE_URL}/logout.php`, {
                method: 'POST'
            });
            
            AppState.user = null;
            AppState.isLoggedIn = false;
            this.updateNavigation();
            
            Utils.showAlert('Logout realizado com sucesso!', 'success');
            
            // Redirecionar para home após 1 segundo
            Utils.redirect('../index.html', 1000);
        } catch (error) {
            Utils.showAlert('Erro ao fazer logout: ' + error.message, 'error');
        }
    }
};

// Validador de formulários
const FormValidator = {
    validateField(field, rules) {
        const value = field.value.trim();
        const errors = [];

        // Verificar se é obrigatório
        if (rules.required && !value) {
            errors.push('Este campo é obrigatório');
        }

        // Verificar comprimento mínimo
        if (rules.minLength && value.length < rules.minLength) {
            errors.push(`Deve ter pelo menos ${rules.minLength} caracteres`);
        }

        // Verificar email
        if (rules.email && value && !Utils.isValidEmail(value)) {
            errors.push('Email inválido');
        }

        // Verificar BI
        if (rules.bi && value && !Utils.isValidBI(value)) {
            errors.push('BI deve ter pelo menos 8 dígitos');
        }

        // Verificar telefone
        if (rules.phone && value && !Utils.isValidPhone(value)) {
            errors.push('Formato: +258 84 123456');
        }

        // Verificar data de nascimento (maior de idade)
        if (rules.birthDate && value) {
            const birthDate = new Date(value);
            const today = new Date();
            const age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
            
            if (age < 18) {
                errors.push('Deve ser maior de 18 anos');
            }
        }

        // Mostrar/esconder erros
        const errorElement = document.getElementById(field.name + 'Error');
        if (errorElement) {
            if (errors.length > 0) {
                errorElement.textContent = errors[0];
                field.classList.add('error');
            } else {
                errorElement.textContent = '';
                field.classList.remove('error');
            }
        }

        return errors.length === 0;
    },

    validateForm(form, rules) {
        let isValid = true;
        
        for (const fieldName in rules) {
            const field = form.querySelector(`[name="${fieldName}"]`);
            if (field) {
                const fieldValid = this.validateField(field, rules[fieldName]);
                if (!fieldValid) {
                    isValid = false;
                }
            }
        }

        return isValid;
    }
};

// Inicialização da aplicação
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar status de autenticação
    await AuthManager.checkAuthStatus();
    
    // Adicionar event listeners globais
    document.addEventListener('click', function(e) {
        // Fechar alertas ao clicar no X
        if (e.target.classList.contains('alert-close')) {
            e.target.closest('.alert').remove();
        }
    });

    // Adicionar validação em tempo real para formulários
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        const inputs = form.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('blur', function() {
                // A validação específica será implementada em cada página
            });
        });
    });

    // Marcar link ativo na navegação
    const currentPage = window.location.pathname.split('/').pop();
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        const linkPage = link.getAttribute('href').split('/').pop();
        if (linkPage === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
});

// Exportar para uso global
window.Utils = Utils;
window.AuthManager = AuthManager;
window.FormValidator = FormValidator;
window.AppState = AppState;
window.API_BASE_URL = API_BASE_URL;
