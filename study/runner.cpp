#include "Vtop.h"
#include "verilated.h"
#include <array>
#include <deque>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>

int main(int argc, char** argv) {
 try {
  Verilated::commandArgs(argc, argv);
  if (argc != 3) throw std::runtime_error("usage: runner words.txt trace.csv");
  std::ifstream words(argv[1]); std::ofstream out(argv[2]);
  if(!words || !out) throw std::runtime_error("file open failed");
  out << "case,cycle,ready,vin,rin,vout,in0,in1,in2,in3,out0,out1\n";
  std::string word; unsigned id=0;
  while(words >> word) {
   Vtop dut; std::array<unsigned,4> seq{}; std::array<std::deque<unsigned>,4> pending;
   dut.reset=1; dut.valid_in=0; dut.ready_out=0;
   for(int r=0;r<2;r++){dut.clk=0;dut.eval();dut.clk=1;dut.eval();}
   dut.reset=0;
   for(unsigned cycle=0;cycle<176;cycle++) {
    dut.clk=0; dut.valid_in=cycle<160 ? 15 : 0;
    dut.ready_out=cycle<160 ? word[cycle%word.size()]-'0' : 3;
    for(unsigned i=0;i<4;i++) dut.data_in[i]=(i<<24)|seq[i];
    dut.eval();
    out << id << ',' << cycle << ',' << unsigned(dut.ready_out) << ',' << unsigned(dut.valid_in) << ',' << unsigned(dut.ready_in) << ',' << unsigned(dut.valid_out);
    for(unsigned i=0;i<4;i++) out << ',' << dut.data_in[i];
    auto d=static_cast<uint64_t>(dut.data_out);
    out << ',' << static_cast<uint32_t>(d) << ',' << static_cast<uint32_t>(d>>32) << '\n';
    for(unsigned i=0;i<4;i++) if((dut.valid_in & dut.ready_in) & (1<<i)) {pending[i].push_back(dut.data_in[i]);seq[i]++;}
    for(unsigned lane=0;lane<2;lane++) if((dut.valid_out & dut.ready_out)&(1<<lane)) {
     unsigned token=static_cast<uint32_t>(d>>(lane*32)), src=token>>24;
     if(src>=4 || src%2!=lane || pending[src].empty() || pending[src].front()!=token) throw std::runtime_error("routing/order/duplicate failure");
     pending[src].pop_front();
    }
    dut.clk=1;dut.eval();
   }
   for(auto& q:pending) if(!q.empty()) throw std::runtime_error("undrained token loss");
   dut.final(); id++;
  }
  if(id!=316) throw std::runtime_error("wrong number of cases");
  std::cout << "PASS " << id << " cases; routing/order/duplication/drain checked\n";
 } catch(const std::exception& e) {std::cerr << e.what() << '\n';return 1;}
}
