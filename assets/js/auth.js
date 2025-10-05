// Gerenciador de autenticação para páginas de login e registro
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se usuário já está logado
    if (AppState.isLoggedIn) {
        // Redirecionar para página de viagens se já estiver logado
        Utils.redirect('viagens.html');
        return;
    }

    // Configurar formulário de login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        setupLoginForm(loginForm);
    }

    // Configurar formulário de registro
    const registroForm = document.getElementById('registroForm');
    if (registroForm) {
        setupRegistroForm(registroForm);
    }
});

// Configurar formulário de login
function setupLoginForm(form) {
    const emailField = form.querySelector('#email');
    const senhaField = form.querySelector('#senha');
    const submitBtn = form.querySelector('#loginBtn');
    const btnText = form.querySelector('#loginBtnText');
    const spinner = form.querySelector('#loginSpinner');

    // Validação em tempo real
    emailField.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, email: true });
    });

    senhaField.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, minLength: 6 });
    });

    // Submissão do formulário
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Validar formulário
        const rules = {
            email: { required: true, email: true },
            senha: { required: true, minLength: 6 }
        };

        if (!FormValidator.validateForm(form, rules)) {
            Utils.showAlert('Por favor, corrija os erros no formulário', 'error');
            return;
        }

        // Mostrar loading
        submitBtn.disabled = true;
        btnText.classList.add('hidden');
        spinner.classList.remove('hidden');

        try {
            const formData = new FormData(form);
            const data = {
                email: formData.get('email'),
                senha: formData.get('senha')
            };

            const response = await Utils.request(`${API_BASE_URL}/login.php`, {
                method: 'POST',
                body: JSON.stringify(data)
            });

            if (response.success) {
                Utils.showAlert('Login realizado com sucesso!', 'success');
                
                // Atualizar estado da aplicação
                AppState.user = response.user;
                AppState.isLoggedIn = true;
                AuthManager.updateNavigation();

                // Redirecionar após 1 segundo
                Utils.redirect('viagens.html', 1000);
            } else {
                Utils.showAlert(response.message, 'error');
            }
        } catch (error) {
            Utils.showAlert('Erro ao fazer login: ' + error.message, 'error');
        } finally {
            // Esconder loading
            submitBtn.disabled = false;
            btnText.classList.remove('hidden');
            spinner.classList.add('hidden');
        }
    });
}

// Configurar formulário de registro
function setupRegistroForm(form) {
    const fields = {
        nome: form.querySelector('#nome'),
        bi: form.querySelector('#bi'),
        sexo: form.querySelector('#sexo'),
        data_nascimento: form.querySelector('#data_nascimento'),
        endereco: form.querySelector('#endereco'),
        telefone: form.querySelector('#telefone'),
        email: form.querySelector('#email'),
        local_trabalho_estudo: form.querySelector('#local_trabalho_estudo'),
        senha: form.querySelector('#senha'),
        confirmar_senha: form.querySelector('#confirmar_senha')
    };

    const submitBtn = form.querySelector('#registroBtn');
    const btnText = form.querySelector('#registroBtnText');
    const spinner = form.querySelector('#registroSpinner');

    // Validação em tempo real
    fields.nome.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, minLength: 2 });
    });

    fields.bi.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, bi: true });
    });

    fields.sexo.addEventListener('change', function() {
        FormValidator.validateField(this, { required: true });
    });

    fields.data_nascimento.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, birthDate: true });
    });

    fields.endereco.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, minLength: 10 });
    });

    fields.telefone.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, phone: true });
    });

    fields.email.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, email: true });
    });

    fields.senha.addEventListener('blur', function() {
        FormValidator.validateField(this, { required: true, minLength: 6 });
        
        // Revalidar confirmação de senha se já foi preenchida
        if (fields.confirmar_senha.value) {
            validatePasswordConfirmation();
        }
    });

    fields.confirmar_senha.addEventListener('blur', validatePasswordConfirmation);

    function validatePasswordConfirmation() {
        const senha = fields.senha.value;
        const confirmarSenha = fields.confirmar_senha.value;
        const errorElement = document.getElementById('confirmar_senhaError');

        if (confirmarSenha && senha !== confirmarSenha) {
            errorElement.textContent = 'As senhas não coincidem';
            fields.confirmar_senha.classList.add('error');
            return false;
        } else {
            errorElement.textContent = '';
            fields.confirmar_senha.classList.remove('error');
            return true;
        }
    }

    // Submissão do formulário
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Validar formulário
        const rules = {
            nome: { required: true, minLength: 2 },
            bi: { required: true, bi: true },
            sexo: { required: true },
            data_nascimento: { required: true, birthDate: true },
            endereco: { required: true, minLength: 10 },
            telefone: { required: true, phone: true },
            email: { required: true, email: true },
            senha: { required: true, minLength: 6 }
        };

        if (!FormValidator.validateForm(form, rules)) {
            Utils.showAlert('Por favor, corrija os erros no formulário', 'error');
            return;
        }

        // Validar confirmação de senha
        if (!validatePasswordConfirmation()) {
            Utils.showAlert('As senhas não coincidem', 'error');
            return;
        }

        // Mostrar loading
        submitBtn.disabled = true;
        btnText.classList.add('hidden');
        spinner.classList.remove('hidden');

        try {
            const formData = new FormData(form);
            const data = {
                nome: formData.get('nome'),
                bi: formData.get('bi'),
                sexo: formData.get('sexo'),
                data_nascimento: formData.get('data_nascimento'),
                endereco: formData.get('endereco'),
                telefone: formData.get('telefone'),
                email: formData.get('email'),
                local_trabalho_estudo: formData.get('local_trabalho_estudo'),
                senha: formData.get('senha')
            };

            const response = await Utils.request(`${API_BASE_URL}/registro.php`, {
                method: 'POST',
                body: JSON.stringify(data)
            });

            if (response.success) {
                Utils.showAlert('Conta criada com sucesso! Redirecionando para login...', 'success');
                
                // Redirecionar para login após 2 segundos
                Utils.redirect('login.html', 2000);
            } else {
                Utils.showAlert(response.message, 'error');
            }
        } catch (error) {
            Utils.showAlert('Erro ao criar conta: ' + error.message, 'error');
        } finally {
            // Esconder loading
            submitBtn.disabled = false;
            btnText.classList.remove('hidden');
            spinner.classList.add('hidden');
        }
    });

    // Formatação automática do telefone
    fields.telefone.addEventListener('input', function() {
        let value = this.value.replace(/\D/g, '');
        
        if (value.startsWith('258')) {
            value = '+' + value;
        } else if (value.startsWith('84') || value.startsWith('82') || value.startsWith('83') || value.startsWith('85') || value.startsWith('86') || value.startsWith('87')) {
            value = '+258 ' + value;
        }
        
        // Formatar: +258 84 123456
        if (value.startsWith('+258')) {
            const digits = value.replace('+258', '').replace(/\s/g, '');
            if (digits.length >= 2) {
                value = '+258 ' + digits.substring(0, 2);
                if (digits.length > 2) {
                    value += ' ' + digits.substring(2, 9);
                }
            }
        }
        
        this.value = value;
    });

    // Formatação automática do BI
    fields.bi.addEventListener('input', function() {
        this.value = this.value.replace(/\D/g, '');
    });
}

// Função para preencher dados de demonstração (apenas para desenvolvimento)
function fillDemoData(type = 'client') {
    if (type === 'client') {
        const form = document.getElementById('registroForm');
        if (form) {
            form.querySelector('#nome').value = 'Maria Santos';
            form.querySelector('#bi').value = '123456789';
            form.querySelector('#sexo').value = 'Feminino';
            form.querySelector('#data_nascimento').value = '1992-03-15';
            form.querySelector('#endereco').value = 'Rua da Paz, 456, Beira';
            form.querySelector('#telefone').value = '+258 84 987654';
            form.querySelector('#email').value = 'maria@email.com';
            form.querySelector('#local_trabalho_estudo').value = 'Hospital Central da Beira';
            form.querySelector('#senha').value = 'senha123';
            form.querySelector('#confirmar_senha').value = 'senha123';
        }
    }
}

// Exportar funções para uso global
window.fillDemoData = fillDemoData;
