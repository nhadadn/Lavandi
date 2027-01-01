<?php

namespace Tests\Feature\PedidosLavanderia;

use App\Models\EstadoPedido;
use App\Models\Pedido;
use App\Models\Usuario;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestDox;
use Tests\Feature\Agenda\Soporte\AgendaDePrueba;
use Tests\Feature\Confirmacion\Soporte\PedidosDePrueba;
use Tests\Feature\Estados\Soporte\EstadosDePrueba;
use Tests\Feature\PedidosLavanderia\Soporte\PedidosDeLaLavanderiaDePrueba;
use Tests\Feature\PerfilLavanderia\Soporte\LavanderiasDePrueba;
use Tests\Feature\Plazas\Soporte\PlazasDePrueba;
use Tests\TestCase;

/**
 * Al aceptar un pedido, la lavandería dice el día y la hora en que estará lista la ropa, y quien lo pidió los ve
 * (Orden de Cambio 3, punto I, sin firmar al 2026-12-30: C-370).
 *
 * El pedido de prueba se recoge el jueves 3 de diciembre de 2026, de 11:00 a 12:00, y el reloj empieza a las 09:30.
 *
 * Escenarios: pedidos-lavanderia-E24 a E28 y estados-E37 · Spec:
 * openspec/changes/pedidos-de-la-lavanderia/specs/pedidos-lavanderia/spec.md y
 * openspec/changes/estados-del-pedido/specs/estados/spec.md
 */
class HoraListaTest extends TestCase
{
    use AgendaDePrueba;
    use EstadosDePrueba;
    use LavanderiasDePrueba;
    use PedidosDeLaLavanderiaDePrueba;
    use PedidosDePrueba;
    use PlazasDePrueba;
    use RefreshDatabase;

    private const VIERNES_A_LAS_CINCO = ['fecha' => '2026-12-04', 'hora' => '17:00'];

    private const COMO_SALE = ['instante' => '2026-12-04T17:00:00-06:00', 'fecha' => '2026-12-04', 'hora' => '17:00'];

    private const FALTA = 'Elige el día y la hora en que estará lista la ropa.';

    private const MUY_PRONTO = 'Elige una hora que sea después de la recolección y que no haya pasado.';

    private const MUY_LEJOS = 'Ese día está muy lejos. Elige uno más cercano.';

    private Usuario $cuenta;

    private Pedido $pedido;

    private Usuario $socio;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prepararPedido();
        $this->cuenta = $this->cuentaDeUsuario();
        $this->pedido = $this->pedidoConfirmadoDe($this->cuenta);
        $this->socio = $this->cuentaDeLaLavanderia($this->pedido);
    }

    #[TestDox('pedidos-lavanderia-E24: la lavandería acepta con el día y la hora en que estará lista la ropa; el servidor los guarda en UTC y los responde en la hora de la plaza')]
    public function test_pedidos_lavanderia_e24_acepta_con_el_dia_y_la_hora(): void
    {
        $this->aceptarPedido($this->socio, $this->pedido->id_publico, self::VIERNES_A_LAS_CINCO)
            ->assertOk()
            ->assertJsonPath('pedido.estado.codigo', EstadoPedido::ACEPTADO)
            ->assertJsonPath('pedido.estara_lista', self::COMO_SALE)
            ->assertJsonPath('pedido.puede_estar_lista', null);

        $this->assertTrue($this->pedido->fresh()->estara_lista_en->eq(CarbonImmutable::parse('2026-12-04 23:00:00', 'UTC')));
    }

    #[TestDox('pedidos-lavanderia-E24: el estado y la hora se guardan juntos: si el evento no se guarda, la hora tampoco')]
    public function test_pedidos_lavanderia_e24_el_estado_y_la_hora_van_juntos(): void
    {
        $eventos = $this->eventosDe($this->pedido);
        DB::unprepared(
            "create function rechazar_evento_de_prueba() returns trigger language plpgsql as \$\$
                begin raise exception 'Evento de prueba rechazado'; end \$\$;
             create trigger rechazar_evento_de_prueba before insert on pedido_eventos
                for each row execute function rechazar_evento_de_prueba();",
        );

        $this->aceptarPedido($this->socio, $this->pedido->id_publico, self::VIERNES_A_LAS_CINCO)->assertServerError();

        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::CONFIRMADO, $eventos);
        $this->assertNull($this->pedido->fresh()->estara_lista_en);
    }

    /**
     * @return array<string, array{array<string, mixed>, list<string>}>
     */
    public static function sinElDiaOLaHora(): array
    {
        return [
            'sin nada, como una app sin actualizar' => [[], ['fecha', 'hora']],
            'sin la hora' => [['fecha' => '2026-12-04'], ['hora']],
            'sin el día' => [['hora' => '17:00'], ['fecha']],
            'con el día vacío' => [['fecha' => '', 'hora' => '17:00'], ['fecha']],
            'con un día que no existe' => [['fecha' => '2026-02-30', 'hora' => '17:00'], ['fecha']],
            'con una hora que no existe' => [['fecha' => '2026-12-04', 'hora' => '25:00'], ['hora']],
            'con otra forma' => [['fecha' => ['2026-12-04'], 'hora' => 17], ['fecha', 'hora']],
        ];
    }

    /**
     * @param  array<string, mixed>  $lista
     * @param  list<string>  $campos
     */
    #[DataProvider('sinElDiaOLaHora')]
    #[TestDox('pedidos-lavanderia-E25: $_dataName, el servidor no acepta el pedido, dice qué falta y el pedido no cambia')]
    public function test_pedidos_lavanderia_e25_sin_el_dia_o_la_hora_no_se_acepta(array $lista, array $campos): void
    {
        $eventos = $this->eventosDe($this->pedido);

        $respuesta = $this->aceptarPedido($this->socio, $this->pedido->id_publico, $lista)->assertUnprocessable();

        $this->assertSame($campos, array_keys($respuesta->json('errors')));
        foreach ($campos as $campo) {
            $this->assertSame([self::FALTA], $respuesta->json("errors.{$campo}"));
        }
        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::CONFIRMADO, $eventos);
        $this->assertNull($this->pedido->fresh()->estara_lista_en);
    }

    /**
     * @return array<string, array{string, string, string, string|null}>
     */
    public static function horas(): array
    {
        return [
            // A las 09:30, antes de la recolección de 11:00 a 12:00: cuenta desde que termina.
            'antes de la recolección' => ['09:30:00', '2026-12-03', '10:00', self::MUY_PRONTO],
            'justo al terminar la recolección' => ['09:30:00', '2026-12-03', '12:00', self::MUY_PRONTO],
            'un minuto después de la recolección' => ['09:30:00', '2026-12-03', '12:01', null],
            'un día que ya pasó' => ['09:30:00', '2026-12-02', '17:00', self::MUY_PRONTO],
            // A las 15:20, con la recolección ya terminada: cuenta desde ahora.
            'una hora que ya pasó' => ['15:20:00', '2026-12-03', '15:00', self::MUY_PRONTO],
            'la hora siguiente' => ['15:20:00', '2026-12-03', '16:00', null],
            // Siete días después de la recolección, completo (config/pedidos.php).
            'el último día, hasta el final' => ['09:30:00', '2026-12-10', '23:00', null],
            'un día después del último' => ['09:30:00', '2026-12-11', '00:00', self::MUY_LEJOS],
        ];
    }

    #[DataProvider('horas')]
    #[TestDox('pedidos-lavanderia-E26: con $_dataName ($ahora → $fecha $hora), el servidor responde: $falla')]
    public function test_pedidos_lavanderia_e26_la_hora_tiene_que_valer(string $ahora, string $fecha, string $hora, ?string $falla): void
    {
        config(['pedidos.dias_para_estar_lista' => 7]);
        $eventos = $this->eventosDe($this->pedido);
        $this->elJuevesALas($ahora);

        $respuesta = $this->aceptarPedido($this->socio, $this->pedido->id_publico, ['fecha' => $fecha, 'hora' => $hora]);

        if ($falla === null) {
            $respuesta->assertOk()->assertJsonPath('pedido.estara_lista.fecha', $fecha)->assertJsonPath('pedido.estara_lista.hora', $hora);

            return;
        }

        $respuesta->assertUnprocessable()->assertJsonPath('errors', ['hora' => [$falla]]);
        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::CONFIRMADO, $eventos);
        $this->assertNull($this->pedido->fresh()->estara_lista_en);
    }

    #[TestDox('pedidos-lavanderia-E26: el pedido por responder dice desde qué hora en punto y hasta qué día se puede poner: después de la recolección o, si ya pasó, después de ahora')]
    public function test_pedidos_lavanderia_e26_el_pedido_dice_que_horas_puede_poner(): void
    {
        config(['pedidos.dias_para_estar_lista' => 7]);

        $this->listaDeLaLavanderia($this->socio)->assertOk()
            ->assertJsonPath('pedidos.0.estara_lista', null)
            ->assertJsonPath('pedidos.0.puede_estar_lista', ['desde' => ['fecha' => '2026-12-03', 'hora' => '13:00'], 'hasta' => '2026-12-10']);

        // Ya casi es otro día: la primera hora en punto es la medianoche del viernes.
        $this->elJuevesALas('23:20:00');

        $this->listaDeLaLavanderia($this->socio)->assertOk()
            ->assertJsonPath('pedidos.0.puede_estar_lista', ['desde' => ['fecha' => '2026-12-04', 'hora' => '00:00'], 'hasta' => '2026-12-11']);
    }

    #[TestDox('pedidos-lavanderia-E26: la primera hora que dice el servidor es una que acepta')]
    public function test_pedidos_lavanderia_e26_la_primera_hora_que_dice_la_acepta(): void
    {
        $desde = $this->listaDeLaLavanderia($this->socio)->json('pedidos.0.puede_estar_lista.desde');

        $this->aceptarPedido($this->socio, $this->pedido->id_publico, $desde)->assertOk();
    }

    #[TestDox('pedidos-lavanderia-E27: la hora no cambia después de aceptar: aceptarlo otra vez con otra hora, aunque no valga, responde que ya fue respondido y deja la primera')]
    public function test_pedidos_lavanderia_e27_la_hora_no_cambia_despues_de_aceptar(): void
    {
        $this->aceptarPedido($this->socio, $this->pedido->id_publico, self::VIERNES_A_LAS_CINCO)->assertOk();
        $eventos = $this->eventosDe($this->pedido);

        foreach ([['fecha' => '2026-12-05', 'hora' => '10:00'], ['fecha' => '2026-12-01', 'hora' => '10:00']] as $otra) {
            $this->aceptarPedido($this->socio, $this->pedido->id_publico, $otra)
                ->assertConflict()
                ->assertJsonPath('message', 'El pedido ya fue respondido.')
                ->assertJsonPath('pedido.estara_lista', self::COMO_SALE);
        }

        $this->assertPedidoSinCambio($this->pedido, EstadoPedido::ACEPTADO, $eventos);
    }

    #[TestDox('pedidos-lavanderia-E28: la lista de la lavandería trae el día y la hora del pedido que aceptó, también cuando avanza')]
    public function test_pedidos_lavanderia_e28_la_lista_trae_el_dia_y_la_hora(): void
    {
        $this->aceptarPedido($this->socio, $this->pedido->id_publico, self::VIERNES_A_LAS_CINCO)->assertOk();
        $this->marcarPedido($this->socio, $this->pedido->id_publico, EstadoPedido::RECOLECTADO)->assertOk();

        $this->listaDeLaLavanderia($this->socio)->assertOk()
            ->assertJsonPath('pedidos.0.estado.codigo', EstadoPedido::RECOLECTADO)
            ->assertJsonPath('pedidos.0.estara_lista', self::COMO_SALE);
    }

    #[TestDox('estados-E37: quien pidió ve el día y la hora en cuanto la lavandería acepta; antes, ninguno')]
    public function test_estados_e37_quien_pidio_ve_el_dia_y_la_hora(): void
    {
        $this->consultarPedido($this->cuenta, $this->pedido->id_publico)->assertOk()->assertJsonPath('pedido.estara_lista', null);

        $this->aceptarPedido($this->socio, $this->pedido->id_publico, self::VIERNES_A_LAS_CINCO)->assertOk();

        $this->consultarPedido($this->cuenta, $this->pedido->id_publico)->assertOk()
            ->assertJsonPath('pedido.estado.codigo', EstadoPedido::CONFIRMADO)
            ->assertJsonPath('pedido.estara_lista', self::COMO_SALE);
    }

    #[TestDox('pedidos-lavanderia-E28 y estados-E37: un pedido aceptado antes de este cambio no tiene hora, y se ve sin ella')]
    public function test_un_pedido_aceptado_antes_se_ve_sin_hora(): void
    {
        $this->aceptarPedido($this->socio, $this->pedido->id_publico)->assertOk();
        DB::table('pedidos')->where('id_pedidos', $this->pedido->getKey())->update(['estara_lista_en' => null]);

        $this->listaDeLaLavanderia($this->socio)->assertOk()->assertJsonPath('pedidos.0.estara_lista', null);
        $this->consultarPedido($this->cuenta, $this->pedido->id_publico)->assertOk()->assertJsonPath('pedido.estara_lista', null);
    }
}
