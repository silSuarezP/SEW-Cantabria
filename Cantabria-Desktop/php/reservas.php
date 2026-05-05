<?php
session_start();

class Database
{
    private $host = "localhost";
    private $user = "DBUSER2026";
    private $password = "DBPWD2026";
    private $dbname = "cantabria_reservas";
    public $conn;

    public function getConnection()
    {
        $this->conn = null;
        try {
            $this->conn = new PDO("mysql:host={$this->host};dbname={$this->dbname};charset=utf8mb4", $this->user, $this->password);
            $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        } catch (PDOException $e) {
            // Falla si la bd o el usuario no existen
        }
        return $this->conn;
    }

    public function initDBAsRoot()
    {
        // Método de conveniencia para arrancar el entorno en 1 clic
        try {
            $rootConn = new PDO("mysql:host={$this->host};charset=utf8mb4", "root", "");
            $rootConn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

            // Ejecutar creacion.sql
            $sqlFile = file_get_contents(__DIR__ . '/creacion.sql');
            $rootConn->exec($sqlFile);

            // Conectar ahora a la BD correcta
            $rootConn->exec("USE cantabria_reservas");

            // Importar CSV categorias
            $linesCat = file(__DIR__ . '/datos_categorias.csv', FILE_IGNORE_NEW_LINES);
            $stmtCat = $rootConn->prepare("INSERT IGNORE INTO categorias (id, nombre_categoria) VALUES (?, ?)");
            for ($i = 1; $i < count($linesCat); $i++) {
                $data = str_getcsv($linesCat[$i]);
                if (count($data) == 2)
                    $stmtCat->execute($data);
            }

            // Importar CSV recursos
            $linesRec = file(__DIR__ . '/datos_recursos.csv', FILE_IGNORE_NEW_LINES);
            $stmtRec = $rootConn->prepare("INSERT IGNORE INTO recursos (id, categoria_id, nombre, descripcion, ocupacion_max, fecha_inicio, fecha_fin, precio) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            for ($i = 1; $i < count($linesRec); $i++) {
                $data = str_getcsv($linesRec[$i]);
                if (count($data) == 8)
                    $stmtRec->execute($data);
            }

            return true;
        } catch (PDOException $e) {
            return $e->getMessage();
        }
    }
}

class UserManager
{
    private $conn;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    public function registrar($nombre, $apellidos, $email, $password)
    {
        try {
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $this->conn->prepare("INSERT INTO usuarios (nombre, apellidos, email, password_hash) VALUES (?, ?, ?, ?)");
            $stmt->execute([$nombre, $apellidos, $email, $hash]);
            return true;
        } catch (PDOException $e) {
            return false;
        }
    }

    public function login($email, $password)
    {
        $stmt = $this->conn->prepare("SELECT id, nombre, apellidos, password_hash FROM usuarios WHERE email = ?");
        $stmt->execute([$email]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row && password_verify($password, $row['password_hash'])) {
            $_SESSION['user_id'] = $row['id'];
            $_SESSION['user_nombre'] = $row['nombre'];
            return true;
        }
        return false;
    }

    public function logout()
    {
        session_destroy();
    }

    public function isLogged()
    {
        return isset($_SESSION['user_id']);
    }
}

class ResourceManager
{
    private $conn;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    public function getRecursos()
    {
        $query = "SELECT r.*, c.nombre_categoria, 
                  (SELECT IFNULL(SUM(plazas), 0) FROM reserva_lineas rl JOIN reservas rv ON rl.reserva_id = rv.id WHERE rl.recurso_id = r.id AND rv.estado = 'Confirmada') as ocupadas 
                  FROM recursos r 
                  JOIN categorias c ON r.categoria_id = c.id";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function getRecurso($id)
    {
        $stmt = $this->conn->prepare("SELECT * FROM recursos WHERE id = ?");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

class ReservationManager
{
    private $conn;

    public function __construct($db)
    {
        $this->conn = $db;
    }

    public function preReservar($usuario_id, $recurso_id, $plazas)
    {
        $resDev = new ResourceManager($this->conn);
        $rec = $resDev->getRecurso($recurso_id);
        if (!$rec)
            return false;

        $subtotal = $plazas * $rec['precio'];

        // Creamos reserva pendiente (Paso previo a la confirmacion y presupuesto)
        $this->conn->beginTransaction();
        try {
            $stmt = $this->conn->prepare("INSERT INTO reservas (usuario_id, estado, presupuesto_total) VALUES (?, 'Pendiente', ?)");
            $stmt->execute([$usuario_id, $subtotal]);
            $reserva_id = $this->conn->lastInsertId();

            $stmt2 = $this->conn->prepare("INSERT INTO reserva_lineas (reserva_id, recurso_id, plazas, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)");
            $stmt2->execute([$reserva_id, $recurso_id, $plazas, $rec['precio'], $subtotal]);

            $this->conn->commit();
            return $reserva_id;
        } catch (PDOException $e) {
            $this->conn->rollBack();
            return false;
        }
    }

    public function getPresupuesto($reserva_id)
    {
        $stmt = $this->conn->prepare("SELECT r.*, rl.plazas, rl.subtotal, rec.nombre as recurso_nombre FROM reservas r JOIN reserva_lineas rl ON r.id = rl.reserva_id JOIN recursos rec ON rl.recurso_id = rec.id WHERE r.id = ?");
        $stmt->execute([$reserva_id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function confirmarReserva($reserva_id)
    {
        $stmt = $this->conn->prepare("UPDATE reservas SET estado = 'Confirmada' WHERE id = ?");
        return $stmt->execute([$reserva_id]);
    }

    public function getMisReservas($usuario_id)
    {
        $query = "SELECT r.*, rl.plazas, rec.nombre as recurso_nombre 
                  FROM reservas r 
                  JOIN reserva_lineas rl ON r.id = rl.reserva_id 
                  JOIN recursos rec ON rl.recurso_id = rec.id 
                  WHERE r.usuario_id = ? ORDER BY r.fecha_reserva DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute([$usuario_id]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function anularReserva($reserva_id, $usuario_id)
    {
        // Verifica propiedad de reserva y estado
        $stmt = $this->conn->prepare("UPDATE reservas SET estado = 'Anulada' WHERE id = ? AND usuario_id = ? AND estado = 'Confirmada'");
        return $stmt->execute([$reserva_id, $usuario_id]);
    }
}

class Controller
{
    public $db;
    public $userMgr;
    public $resMgr;
    public $resvMgr;
    public $msg = "";

    public function __construct()
    {
        $database = new Database();

        // Helper init BBDD (For testing mode)
        if (isset($_POST['init_db'])) {
            $res = $database->initDBAsRoot();
            if ($res === true) {
                $this->msg = "Base de datos inicializada correctamente con root.";
            } else {
                $this->msg = "Error inicializando BD: " . $res;
            }
        }

        $this->db = $database->getConnection();
        if ($this->db) {
            $this->userMgr = new UserManager($this->db);
            $this->resMgr = new ResourceManager($this->db);
            $this->resvMgr = new ReservationManager($this->db);
            $this->handleActions();
        }
    }

    private function handleActions()
    {
        if (isset($_POST['action'])) {
            $accion = $_POST['action'];

            if ($accion == 'registro') {
                if ($this->userMgr->registrar($_POST['nombre'], $_POST['apellidos'], $_POST['email'], $_POST['password'])) {
                    $this->msg = "Usuario registrado con éxito. Puede iniciar sesión.";
                } else {
                    $this->msg = "Error al registrar: el email ya existe o hay un problema con la base de datos.";
                }
            } else if ($accion == 'login') {
                if ($this->userMgr->login($_POST['email'], $_POST['password'])) {
                    $this->msg = "Bienvenido, " . $_SESSION['user_nombre'];
                } else {
                    $this->msg = "Credenciales incorrectas.";
                }
            } else if ($accion == 'logout') {
                $this->userMgr->logout();
                header("Location: reservas.php");
                exit;
            } else if ($accion == 'pre_reservar' && $this->userMgr->isLogged()) {
                $rId = $_POST['recurso_id'];
                $plazas = (int) $_POST['plazas'];
                if ($plazas > 0) {
                    $reserva_id = $this->resvMgr->preReservar($_SESSION['user_id'], $rId, $plazas);
                    if ($reserva_id) {
                        $_SESSION['pending_reserva_id'] = $reserva_id;
                    }
                }
            } else if ($accion == 'confirmar_reserva' && isset($_SESSION['pending_reserva_id'])) {
                $this->resvMgr->confirmarReserva($_SESSION['pending_reserva_id']);
                $this->msg = "Reserva confirmada con éxito.";
                unset($_SESSION['pending_reserva_id']);
            } else if ($accion == 'anular_reserva') {
                $this->resvMgr->anularReserva($_POST['reserva_id'], $_SESSION['user_id']);
                $this->msg = "Reserva anulada.";
            }
        }
    }

    public function renderView()
    {
        if (!$this->db) {
            echo "<article><div style='background:#ef4444; padding:1rem; border-radius:8px;'>";
            echo "<h2>Error de Conexión a Base de Datos</h2>";
            echo "<p>No se pudo conectar a 'cantabria_reservas' usando DBUSER2026. Presione el botón para autoinicializarla como root (solo para propósitos de prueba).</p>";
            echo "<form method='post'><button type='submit' name='init_db' style='background:#0a2524; color:white; padding:10px; border:none; cursor:pointer;'>Inicializar Base de Datos</button></form>";
            echo "</div></article>";
            return;
        }

        if ($this->msg != "") {
            echo "<div style='background:#0f3b39; border-left:4px solid #34d399; padding:1rem; margin-bottom:1rem; color:#fff;'>{$this->msg}</div>";
        }

        // Vista Usuario NO Logueado
        if (!$this->userMgr->isLogged()) {
            $this->renderPublicView();
        } else {
            // Vista Usuario Logueado
            $this->renderUserView();
        }
    }

    private function renderPublicView()
    {
        echo "<article style='margin-bottom:2rem;'>";
        echo "<h2>Identificación de Usuario</h2>";
        echo "<div style='display:flex; gap:2rem; flex-wrap:wrap;'>";

        // Formulario Login
        echo "<div style='flex:1; min-width:300px; background:#0a2524; padding:1.5rem; border-radius:8px; border:1px solid #1a5c58;'>";
        echo "<h3 style='color:#38bdf8; margin-top:0;'>Iniciar Sesión</h3>";
        echo "<form method='post' style='display:flex; flex-direction:column; gap:1rem;'>";
        echo "<input type='hidden' name='action' value='login'>";
        echo "<label style='color:#fff'>Email: <input type='email' name='email' required style='width:100%; padding:0.5rem;'></label>";
        echo "<label style='color:#fff'>Password: <input type='password' name='password' required style='width:100%; padding:0.5rem;'></label>";
        echo "<button type='submit' style='background:#20a38b; color:#fff; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:4px;'>Entrar</button>";
        echo "</form></div>";

        // Formulario Registro
        echo "<div style='flex:1; min-width:300px; background:#0a2524; padding:1.5rem; border-radius:8px; border:1px solid #1a5c58;'>";
        echo "<h3 style='color:#38bdf8; margin-top:0;'>Registro de Nuevo Usuario</h3>";
        echo "<form method='post' style='display:flex; flex-direction:column; gap:1rem;'>";
        echo "<input type='hidden' name='action' value='registro'>";
        echo "<label style='color:#fff'>Nombre: <input type='text' name='nombre' required style='width:100%; padding:0.5rem;'></label>";
        echo "<label style='color:#fff'>Apellidos: <input type='text' name='apellidos' required style='width:100%; padding:0.5rem;'></label>";
        echo "<label style='color:#fff'>Email: <input type='email' name='email' required style='width:100%; padding:0.5rem;'></label>";
        echo "<label style='color:#fff'>Password: <input type='password' name='password' required style='width:100%; padding:0.5rem;'></label>";
        echo "<button type='submit' style='background:#34d399; color:#000; border:none; padding:10px; cursor:pointer; font-weight:bold; border-radius:4px;'>Registrar</button>";
        echo "</form></div>";

        echo "</div></article>";

        // Listado de recursos consultables
        echo "<article><h2>Recursos Turísticos Disponibles</h2>";
        $recursos = $this->resMgr->getRecursos();
        foreach ($recursos as $r) {
            $disp = $r['ocupacion_max'] - $r['ocupadas'];
            echo "<div style='background:#0f3b39; padding:1.5rem; border-radius:8px; margin-bottom:1rem; border-left:5px solid #38bdf8;'>";
            echo "<h3 style='margin-top:0; color:#4ade80;'>{$r['nombre']} ({$r['nombre_categoria']})</h3>";
            echo "<p>{$r['descripcion']}</p>";
            echo "<p><strong>Fecha/Hora:</strong> {$r['fecha_inicio']} a {$r['fecha_fin']}</p>";
            echo "<p><strong>Precio:</strong> {$r['precio']} € | <strong>Plazas disponibles:</strong> {$disp} / {$r['ocupacion_max']}</p>";
            echo "<p style='color:#ef4444; font-weight:bold;'>Para reservar, debe iniciar sesión.</p>";
            echo "</div>";
        }
        echo "</article>";
    }

    private function renderUserView()
    {
        echo "<article style='margin-bottom:2rem;'>";
        echo "<h2>Panel de Control: {$_SESSION['user_nombre']}</h2>";
        echo "<form method='post'><input type='hidden' name='action' value='logout'><button type='submit' style='background:#ef4444; color:#fff; border:none; padding:8px 15px; cursor:pointer; font-weight:bold; border-radius:4px;'>Cerrar Sesión</button></form>";
        echo "</article>";

        // Si hay una reserva pendiente de presupuesto
        if (isset($_SESSION['pending_reserva_id'])) {
            $presupuesto = $this->resvMgr->getPresupuesto($_SESSION['pending_reserva_id']);
            echo "<article style='background:#0f3b39; padding:1.5rem; border-radius:8px; margin-bottom:2rem; border:2px solid #34d399;'>";
            echo "<h2 style='color:#34d399; margin-top:0;'>Presupuesto de Reserva</h2>";
            echo "<p><strong>Recurso:</strong> {$presupuesto['recurso_nombre']}</p>";
            echo "<p><strong>Plazas:</strong> {$presupuesto['plazas']}</p>";
            echo "<p style='font-size:1.5rem; color:#4ade80;'><strong>Total:</strong> {$presupuesto['presupuesto_total']} €</p>";
            echo "<form method='post' style='display:inline-block;'>";
            echo "<input type='hidden' name='action' value='confirmar_reserva'>";
            echo "<button type='submit' style='background:#20a38b; color:#fff; padding:10px 20px; border:none; border-radius:4px; font-weight:bold; cursor:pointer;'>Confirmar Reserva</button>";
            echo "</form>";
            echo "</article>";
        }

        echo "<div style='display:grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap:2rem;'>";

        // Mis reservas
        echo "<div><article><h2 style='color:#38bdf8;'>Mis Reservas</h2>";
        $reservas = $this->resvMgr->getMisReservas($_SESSION['user_id']);
        if (count($reservas) == 0)
            echo "<p>No tienes reservas.</p>";
        foreach ($reservas as $r) {
            $color = $r['estado'] == 'Confirmada' ? '#4ade80' : ($r['estado'] == 'Anulada' ? '#ef4444' : '#fbbf24');
            echo "<div style='background:#0a2524; padding:1rem; border:1px solid #1a5c58; border-radius:8px; margin-bottom:1rem;'>";
            echo "<h4 style='margin-top:0;'>{$r['recurso_nombre']}</h4>";
            echo "<p><strong>Fecha Reserva:</strong> {$r['fecha_reserva']}</p>";
            echo "<p><strong>Plazas:</strong> {$r['plazas']} | <strong style='color:{$color}'>{$r['estado']}</strong></p>";
            echo "<p><strong>Total pagado:</strong> {$r['presupuesto_total']} €</p>";
            if ($r['estado'] == 'Confirmada') {
                echo "<form method='post'><input type='hidden' name='action' value='anular_reserva'><input type='hidden' name='reserva_id' value='{$r['id']}'><button type='submit' style='background:#ef4444; color:white; border:none; padding:5px 10px; cursor:pointer;'>Anular Reserva</button></form>";
            }
            echo "</div>";
        }
        echo "</article></div>";

        // Hacer reservas (Listado recursos)
        echo "<div><article><h2 style='color:#38bdf8;'>Catálogo Turístico</h2>";
        $recursos = $this->resMgr->getRecursos();
        foreach ($recursos as $r) {
            $disp = $r['ocupacion_max'] - $r['ocupadas'];
            echo "<div style='background:#0f3b39; padding:1.5rem; border-radius:8px; margin-bottom:1rem; border-left:5px solid #38bdf8;'>";
            echo "<h3 style='margin-top:0; color:#4ade80;'>{$r['nombre']}</h3>";
            echo "<p>{$r['descripcion']}</p>";
            echo "<p><strong>Fecha/Hora:</strong> {$r['fecha_inicio']} a {$r['fecha_fin']}</p>";
            echo "<p><strong>Precio:</strong> {$r['precio']} € | <strong>Disponibles:</strong> {$disp}/{$r['ocupacion_max']}</p>";
            if ($disp > 0) {
                echo "<form method='post' style='display:flex; gap:10px; align-items:center;'>";
                echo "<input type='hidden' name='action' value='pre_reservar'>";
                echo "<input type='hidden' name='recurso_id' value='{$r['id']}'>";
                echo "<input type='number' name='plazas' min='1' max='{$disp}' value='1' style='width:60px; padding:5px;'>";
                echo "<button type='submit' style='background:#20a38b; color:white; border:none; padding:5px 15px; border-radius:4px; font-weight:bold; cursor:pointer;'>Reservar</button>";
                echo "</form>";
            } else {
                echo "<p style='color:#ef4444; font-weight:bold;'>Agotado</p>";
            }
            echo "</div>";
        }
        echo "</article></div>";
        echo "</div>";
    }
}

$app = new Controller();
?>
<!DOCTYPE html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reservas</title>
    <link rel="stylesheet" href="../estilo/estilo.css">
    <link rel="stylesheet" href="../estilo/layout.css">
</head>

<body>
    <header>
        <h1><a href="../index.html">Turismo en Cantabria</a></h1>
    </header>
    <nav>
        <ul>
            <li><a href="../index.html">Inicio</a></li>
            <li><a href="../gastronomia.html">Gastronomía</a></li>
            <li><a href="../rutas.html">Rutas</a></li>
            <li><a href="../meteorologia.html">Meteorología</a></li>
            <li><a href="../juego.html">Juego</a></li>
            <li><a href="reservas.php" class="activo">Reservas</a></li>
            <li><a href="../ayuda.html">Ayuda</a></li>
        </ul>
    </nav>
    <nav>
        <ul>
            <li><a href="../index.html">Inicio</a></li>
            <li>Reservas</li>
        </ul>
    </nav>
    <main>
        <section>
            <?php $app->renderView(); ?>
        </section>
    </main>
    <footer>
        <p>&copy; 2026 Turismo Cantabria. Proyecto Extraordinaria.</p>
    </footer>
</body>

</html>