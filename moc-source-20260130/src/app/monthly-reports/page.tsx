"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Save, Send, FileText, History, Edit2, Upload, X, Image as ImageIcon, Eye } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { useData, MonthlyReport, ReportItem } from "@/lib/data-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function MonthlyReportPage() {
  const { profile, isOperator } = useAuth();
  const { 
    projects, 
    budgetItems, 
    monthlyReports, 
    addMonthlyReport, 
    updateMonthlyReport,
    deleteMonthlyReport 
  } = useData();
  
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("2026-01");
  const [items, setItems] = useState<ReportItem[]>([]);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  // Initialize selected project based on user role
  useEffect(() => {
    if (!selectedProject && projects.length > 0) {
      if (isOperator && profile?.project_id) {
        setSelectedProject(profile.project_id);
      } else if (!isOperator) {
        setSelectedProject(projects[0].id);
      }
    }
  }, [isOperator, profile, projects, selectedProject]);

  // Initialize items for a new report or when project changes
  useEffect(() => {
    if (!editingReportId && selectedProject) {
      const firstBudgetItem = budgetItems.find(bi => bi.projectId === selectedProject);
      setItems([{
        id: Math.random().toString(36).substr(2, 9),
        budgetItemId: firstBudgetItem?.id || "",
        content: "",
        expense: 0,
        files: []
      }]);
    }
  }, [selectedProject, editingReportId, budgetItems]);

  const filteredHistory = monthlyReports.filter(report => {
    if (isOperator && profile?.project_id) {
      return report.projectId === profile.project_id;
    }
    return true;
  });

  const availableProjects = projects.filter(p => {
    if (isOperator && profile?.project_id) return p.id === profile.project_id;
    return true;
  });

  const projectBudgetItems = budgetItems.filter(item => item.projectId === selectedProject);

  const addItem = () => {
    const newItem: ReportItem = {
      id: Math.random().toString(36).substr(2, 9),
      budgetItemId: projectBudgetItems[0]?.id || "",
      content: "",
      expense: 0,
      files: []
    };
    setItems([...items, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const updateItem = (id: string, field: keyof ReportItem, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleFileUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error("檔案大小不能超過 10MB");
        return;
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        toast.error("僅支援 JPEG、PNG、GIF、WebP 和 PDF 格式");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const fileInfo = {
          data: base64String,
          name: file.name,
          type: file.type,
          size: file.size
        };
        
        setItems(items.map(item => 
          item.id === id 
            ? { ...item, files: [...(item.files || []), fileInfo] } 
            : item
        ));
        toast.success(`單據「${file.name}」已上傳`);
      };
      reader.onerror = () => {
        toast.error("檔案上傳失敗，請重試");
      };
      reader.readAsDataURL(file);
    }
    // Clear the input to allow re-uploading the same file
    e.target.value = '';
  };

  const removeFile = (itemId: string, fileIndex: number) => {
    const item = items.find(i => i.id === itemId);
    if (item && item.files && item.files[fileIndex]) {
      const fileName = typeof item.files[fileIndex] === 'string' ? 
        `檔案 ${fileIndex + 1}` : 
        (item.files[fileIndex] as any).name || `檔案 ${fileIndex + 1}`;
      
      setItems(items.map(item => 
        item.id === itemId 
          ? { ...item, files: item.files?.filter((_, i) => i !== fileIndex) } 
          : item
      ));
      toast.success(`「${fileName}」已刪除`);
    }
  };

  const handleSave = () => {
    // Basic validation
    if (!selectedProject) {
      toast.error("請先選擇專案");
      return;
    }

    if (!selectedMonth) {
      toast.error("請先選擇填報月份");
      return;
    }

    let reportId = editingReportId;
    const projectName = projects.find(p => p.id === selectedProject)?.name || selectedProject;
    
    if (!reportId) {
      // Generate ID: Plan Number + Sequence (Count of reports for this project)
      const projectReports = monthlyReports.filter(r => r.projectId === selectedProject);
      const sequence = projectReports.length + 1;
      reportId = `${selectedProject}-${sequence.toString().padStart(2, '0')}`;
    }

    const report: MonthlyReport = {
      id: reportId,
      projectId: selectedProject,
      month: selectedMonth,
      items: items.map(i => ({ ...i })),
      status: "草稿",
      submittedAt: new Date().toLocaleString()
    };
    
    try {
      if (editingReportId) {
        updateMonthlyReport(report);
        toast.success(`「${projectName}」${selectedMonth}月報草稿已更新`, {
          description: `月報編號：${reportId}`
        });
      } else {
        addMonthlyReport(report);
        setEditingReportId(report.id);
        toast.success(`「${projectName}」${selectedMonth}月報草稿已儲存`, {
          description: `月報編號：${reportId}`
        });
      }
    } catch (error) {
      console.error("儲存草稿時發生錯誤:", error);
      toast.error("儲存草稿時發生錯誤，請重試");
    }
  };

  const handleSubmit = () => {
    // Validation checks
    if (!selectedProject) {
      toast.error("請先選擇專案");
      return;
    }

    if (!selectedMonth) {
      toast.error("請先選擇填報月份");
      return;
    }

    if (items.length === 0) {
      toast.error("請至少新增一個工作事項");
      return;
    }

    // Check for empty required fields
    const emptyItems = items.filter(i => !i.budgetItemId || !i.content.trim());
    if (emptyItems.length > 0) {
      toast.error("請完成所有工作事項的必填欄位（預算科目和執行說明）");
      return;
    }

    // Check for negative expenses
    const invalidExpenses = items.filter(i => Number(i.expense) < 0);
    if (invalidExpenses.length > 0) {
      toast.error("支出金額不能為負數");
      return;
    }

    let reportId = editingReportId;
    const projectName = projects.find(p => p.id === selectedProject)?.name || selectedProject;
    
    if (!reportId) {
      // Generate ID: Plan Number + Sequence
      const projectReports = monthlyReports.filter(r => r.projectId === selectedProject);
      const sequence = projectReports.length + 1;
      reportId = `${selectedProject}-${sequence.toString().padStart(2, '0')}`;
    }

    const report: MonthlyReport = {
      id: reportId,
      projectId: selectedProject,
      month: selectedMonth,
      items: items.map(i => ({ ...i })),
      status: "待審核",
      submittedAt: new Date().toLocaleString()
    };

    try {
      if (editingReportId) {
        updateMonthlyReport(report);
        toast.success(`「${projectName}」${selectedMonth}月報修改已成功提交`, {
          description: `月報編號：${reportId}`
        });
      } else {
        addMonthlyReport(report);
        toast.success(`「${projectName}」${selectedMonth}月報已成功提交核定`, {
          description: `月報編號：${reportId}，申報總額：$${totalExpense.toLocaleString()}`
        });
      }
      
      // Reset form state
      setEditingReportId(null);
      setIsEditDialogOpen(false);
      setItems([]);
      
    } catch (error) {
      console.error("提交月報時發生錯誤:", error);
      toast.error("提交月報時發生錯誤，請重試");
    }
  };

  const handleCancelEdit = () => {
    if (items.length > 0 && !confirm("確定要取消編輯嗎？未儲存的內容將會遺失。")) {
      return;
    }
    setEditingReportId(null);
    setIsEditDialogOpen(false);
    setItems([]);
    toast.info("已取消編輯");
  };

    const handleEditHistory = (report: MonthlyReport) => {
      // Clear any existing editing state first
      setEditingReportId(null);
      setIsEditDialogOpen(false);
      setItems([]);
      
      // Use setTimeout to ensure state updates are processed sequentially
      setTimeout(() => {
        setSelectedProject(report.projectId);
        setTimeout(() => {
          setSelectedMonth(report.month);
          setTimeout(() => {
            const processedItems = report.items.map(item => ({ 
              ...item, 
              id: item.id || Math.random().toString(36).substr(2, 9), // Ensure each item has a unique ID
              files: item.files || [],
              content: item.content || "",
              expense: item.expense || 0
            }));
            setItems(processedItems);
            setEditingReportId(report.id);
            setIsEditDialogOpen(true);
            toast.info(`正在編輯 ${report.month} 月報`);
          }, 100);
        }, 100);
      }, 100);
    };

    const handleDeleteReport = (id: string) => {
      const report = monthlyReports.find(r => r.id === id);
      const projectName = projects.find(p => p.id === report?.projectId)?.name || report?.projectId || '';
      
      if (confirm(`確定要刪除「${projectName}」${report?.month}月報嗎？\n\n此操作無法復原，請確認後再繼續。`)) {
        try {
          deleteMonthlyReport(id);
          toast.success(`「${projectName}」${report?.month}月報已刪除`, {
            description: `月報編號：${id}`
          });
        } catch (error) {
          console.error("刪除月報時發生錯誤:", error);
          toast.error("刪除月報時發生錯誤，請重試");
        }
      }
    };

    const totalExpense = items.reduce((acc, item) => acc + (Number(item.expense) || 0), 0);

  return (
    <div className="flex flex-col gap-6 p-6">
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => !open && handleCancelEdit()}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto text-zinc-900">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">編輯月報 - {editingReportId}</DialogTitle>
          </DialogHeader>
          
          <div className="bg-blue-50/50 p-4 rounded-lg border border-blue-100 space-y-1 my-4">
            <p className="text-sm"><strong>計畫：</strong>{projects.find(p => p.id === selectedProject)?.name}</p>
            <p className="text-sm"><strong>執行單位：</strong>{profile?.organization || "嘚嘚工作室"}</p>
            <p className="text-sm"><strong>填報月份：</strong>{selectedMonth}</p>
          </div>

          <div className="space-y-6 text-zinc-900">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">工作事項與支出明細</h3>
              <Button variant="outline" size="sm" onClick={addItem} className="flex gap-2 border-dashed">
                <Plus className="h-4 w-4" />
                新增工作事項
              </Button>
            </div>

            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="relative border rounded-lg p-4 bg-white shadow-sm">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 text-zinc-400 hover:text-red-500 h-8 w-8"
                    onClick={() => removeItem(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="md:col-span-1 space-y-1">
                      <label className="text-xs font-bold text-zinc-600">預算科目</label>
                      <Select 
                        value={item.budgetItemId} 
                        onValueChange={(val) => updateItem(item.id, 'budgetItemId', val)}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="選擇科目" />
                        </SelectTrigger>
                        <SelectContent>
                          {projectBudgetItems.map((bi) => (
                            <SelectItem key={bi.id} value={bi.id}>{bi.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-xs font-bold text-zinc-600">執行說明</label>
                      <Input 
                        placeholder="描述內容..." 
                        value={item.content}
                        onChange={(e) => updateItem(item.id, 'content', e.target.value)}
                        className="h-9"
                      />
                    </div>
                    <div className="md:col-span-1 space-y-1">
                      <label className="text-xs font-bold text-zinc-600">支出金額</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">$</span>
                        <Input 
                          type="number"
                          value={item.expense}
                          onChange={(e) => updateItem(item.id, 'expense', Number(e.target.value))}
                          className="pl-7 h-9"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm font-medium">
                本月申報總額：<span className="text-blue-600 text-lg font-bold">${totalExpense.toLocaleString()}</span>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={handleCancelEdit}>取消</Button>
                <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 px-8 text-white">儲存月報</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewFile} onOpenChange={(open) => !open && setPreviewFile(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>單據預覽</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center p-4">
            {previewFile?.startsWith('data:application/pdf') || previewFile?.startsWith('application/pdf') ? (
              <iframe 
                src={previewFile} 
                className="w-full h-[70vh] border rounded" 
                title="PDF Preview"
              />
            ) : previewFile?.startsWith('data:image') || previewFile?.startsWith('image/') ? (
              <img 
                src={previewFile || ""} 
                alt="Preview" 
                className="max-w-full h-auto object-contain max-h-[70vh]" 
              />
            ) : (
              <div className="text-center p-8 text-zinc-500">
                <FileText className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p>無法預覽此檔案格式</p>
                <p className="text-sm mt-2">請下載檔案後查看</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">月報填報</h1>
          {editingReportId && (
            <Badge variant="outline" className="w-fit text-blue-600 border-blue-200 bg-blue-50">
              正在編輯月報 (ID: {editingReportId})
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          {editingReportId && (
            <Button variant="ghost" onClick={handleCancelEdit} className="text-zinc-500">
              取消編輯
            </Button>
          )}
          <Button variant="outline" onClick={handleSave} className="flex gap-2">
            <Save className="h-4 w-4" />
            儲存草稿
          </Button>
          <Button onClick={handleSubmit} className="flex gap-2 bg-blue-600 hover:bg-blue-700">
            <Send className="h-4 w-4" />
            {editingReportId ? "儲存修改" : "提交月報"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <span className="font-medium text-zinc-700 whitespace-nowrap">選擇專案：</span>
              <Select value={selectedProject} onValueChange={setSelectedProject} disabled={isOperator || !!editingReportId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="請選擇專案" />
                </SelectTrigger>
                <SelectContent>
                  {availableProjects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-4">
              <span className="font-medium text-zinc-700 whitespace-nowrap">填報月份：</span>
              <Select value={selectedMonth} onValueChange={setSelectedMonth} disabled={!!editingReportId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="請選擇月份" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2026-02">2026年 2月</SelectItem>
                  <SelectItem value="2026-01">2026年 1月</SelectItem>
                  <SelectItem value="2025-12">2025年 12月</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center h-full gap-2">
              <p className="text-sm text-zinc-500 font-medium">本月申報總額</p>
              <p className="text-3xl font-bold text-blue-600">${totalExpense.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>工作事項與支出明細</CardTitle>
          <Button variant="outline" size="sm" onClick={addItem} className="flex gap-2 border-dashed">
            <Plus className="h-4 w-4" />
            新增工作事項
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {items.map((item) => (
              <div key={item.id} className="relative border rounded-lg p-6 bg-zinc-50/50 shadow-sm">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute top-2 right-2 text-zinc-400 hover:text-red-500"
                  onClick={() => removeItem(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                
                <div className="grid gap-6 md:grid-cols-4">
                  <div className="md:col-span-1 space-y-2">
                    <label className="text-sm font-bold text-zinc-600">對應工作項目 (預算科目)</label>
                    <Select 
                      value={item.budgetItemId} 
                      onValueChange={(val) => updateItem(item.id, 'budgetItemId', val)}
                    >
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="請選擇預算科目" />
                      </SelectTrigger>
                      <SelectContent>
                        {projectBudgetItems.map((bi) => (
                          <SelectItem key={bi.id} value={bi.id}>{bi.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="text-sm font-bold text-zinc-600">執行內容說明</label>
                    <Textarea 
                      placeholder="請描述本月執行之具體內容..." 
                      value={item.content}
                      onChange={(e) => updateItem(item.id, 'content', e.target.value)}
                      className="bg-white min-h-[80px]"
                    />
                  </div>
                  <div className="md:col-span-1 space-y-2">
                    <label className="text-sm font-bold text-zinc-600">本月支出金額</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">$</span>
                      <Input 
                        type="number"
                        placeholder="0" 
                        value={item.expense}
                        onChange={(e) => updateItem(item.id, 'expense', Number(e.target.value))}
                        className="bg-white pl-7"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="text-sm font-bold text-zinc-600 flex items-center gap-2">
                    <Upload className="h-4 w-4" />
                    上傳單據 / 附件
                  </label>
                  <div className="flex flex-wrap gap-4">
                    {item.files?.map((file, idx) => {
                      const isImage = typeof file === 'string' ? 
                        file.startsWith('data:image') : 
                        (file as any).type?.startsWith('image/');
                      const fileName = typeof file === 'string' ? 
                        `檔案 ${idx + 1}` : 
                        (file as any).name || `檔案 ${idx + 1}`;
                      const fileData = typeof file === 'string' ? file : (file as any).data;
                      
                      return (
                        <div key={idx} className="group relative w-24 h-24 rounded-lg border bg-white overflow-hidden shadow-sm">
                          {isImage ? (
                            <img src={fileData} alt={fileName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-400 p-1">
                              <FileText className="h-6 w-6 mb-1" />
                              <span className="text-[8px] text-center break-words">{fileName}</span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-6 w-6 text-white hover:text-white hover:bg-white/20"
                              onClick={() => setPreviewFile(fileData)}
                              title="預覽"
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-6 w-6 text-white hover:text-red-400 hover:bg-white/20"
                              onClick={() => removeFile(item.id, idx)}
                              title="刪除"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                    <label className="w-24 h-24 flex flex-col items-center justify-center border-2 border-dashed rounded-lg cursor-pointer hover:bg-zinc-100 transition-colors text-zinc-400 hover:text-zinc-600">
                      <Plus className="h-6 w-6 mb-1" />
                      <span className="text-xs">新增</span>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*,.pdf"
                        onChange={(e) => handleFileUpload(item.id, e)}
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}

            {items.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-zinc-500 border-2 border-dashed rounded-lg">
                <FileText className="h-12 w-12 mb-2 opacity-20" />
                <p>尚無填報資料，請點擊右上角「新增工作事項」</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-zinc-500" />
            提交歷史紀錄
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>月份</TableHead>
                <TableHead>專案名稱</TableHead>
                <TableHead>申報金額</TableHead>
                <TableHead>提交時間</TableHead>
                <TableHead>狀態</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHistory.map((report) => {
                const project = projects.find(p => p.id === report.projectId);
                const total = report.items.reduce((sum, item) => sum + (Number(item.expense) || 0), 0);
                return (
                  <TableRow key={report.id}>
                    <TableCell className="font-medium">{report.month}</TableCell>
                    <TableCell>{project?.name}</TableCell>
                    <TableCell>${total.toLocaleString()}</TableCell>
                    <TableCell className="text-zinc-500 text-xs">{report.submittedAt}</TableCell>
                    <TableCell>
                      <Badge variant={report.status === '已核定' ? 'default' : 'secondary'}>
                        {report.status}
                      </Badge>
                    </TableCell>
                      <TableCell className="text-right flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-blue-600 flex gap-1"
                          onClick={() => handleEditHistory(report)}
                        >
                          <Edit2 className="h-4 w-4" />
                          編輯
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 flex gap-1"
                          onClick={() => handleDeleteReport(report.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          刪除
                        </Button>
                      </TableCell>
                  </TableRow>
                );
              })}
              {filteredHistory.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-zinc-400">尚無歷史紀錄</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
