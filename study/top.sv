module top #(parameter VARIANT=0)(
 input wire clk, reset,
 input wire [3:0] valid_in,
 input wire [3:0][31:0] data_in,
 output wire [3:0] ready_in,
 output wire [1:0] valid_out,
 output wire [1:0][31:0] data_out,
 input wire [1:0] ready_out
);
 if (VARIANT < 2) begin : grouped
  VX_stream_arb #(.NUM_INPUTS(4), .NUM_OUTPUTS(2), .DATAW(32), .MAX_FANOUT(0), .OUT_BUF(VARIANT == 1 ? 2 : 0)) arb (
   .clk(clk), .reset(reset), .valid_in(valid_in), .data_in(data_in), .ready_in(ready_in),
   .valid_out(valid_out), .data_out(data_out), .ready_out(ready_out), .sel_out()
  );
 end else begin : independent_lanes
  for(genvar lane=0; lane<2; lane++) begin : ports
   VX_stream_arb #(.NUM_INPUTS(2), .NUM_OUTPUTS(1), .DATAW(32), .MAX_FANOUT(0), .OUT_BUF(0)) arb (
    .clk(clk), .reset(reset), .valid_in({valid_in[lane+2],valid_in[lane]}),
    .data_in({data_in[lane+2],data_in[lane]}), .ready_in({ready_in[lane+2],ready_in[lane]}),
    .valid_out(valid_out[lane]), .data_out(data_out[lane]), .ready_out(ready_out[lane]), .sel_out()
   );
  end
 end
endmodule
