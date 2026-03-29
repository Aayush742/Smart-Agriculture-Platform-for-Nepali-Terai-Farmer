const Button = ({ children, onClick, type = 'button', variant = 'primary', disabled = false, style }) => {
    const baseStyle = {
        padding: '0.8rem 1.5rem',
        borderRadius: '12px',
        fontWeight: '600',
        width: '100%',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.3s ease',
        border: 'none',
        outline: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
    };

    const variants = {
        primary: {
            background: 'var(--primary)',
            color: 'white',
        },
        secondary: {
            background: 'var(--secondary)',
            color: 'white',
        },
        outline: {
            background: 'transparent',
            border: '1px solid var(--primary)',
            color: 'var(--primary)',
        }
    };

    const currentStyle = { ...baseStyle, ...variants[variant], ...style };

    return (
        <button type={type} onClick={onClick} disabled={disabled} style={currentStyle} className="btn-hover-effect">
            {children}
        </button>
    );
};

export default Button;
